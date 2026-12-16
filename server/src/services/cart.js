const { ObjectId } = require("mongodb");
const { AppError } = require("../errors");
const { MAX_QTY_PER_LINE } = require("../constants");
const { computeTotals } = require("./cartTotals");

// One cart per user: { userUid, items: [{ bookId, qty }], createdAt, updatedAt }. The cart stores
// only ids and quantities. Titles, prices and stock are read from the books every time, so a
// price change or a sold-out book shows up in the cart straight away.
//
// shortcut: each change reads the cart and writes it back, so two changes at the same instant
// can overwrite each other. Fine for one person's cart; use $inc/$pull updates if that matters.

const BOOK_FIELDS = { title: 1, authors: 1, category: 1, coverUrl: 1, pricePaise: 1, stock: 1, isActive: 1 };

const toObjectId = (id) => (/^[a-f0-9]{24}$/i.test(String(id)) ? new ObjectId(String(id)) : null);

async function readItems(db, uid) {
  const cart = await db.collection("carts").findOne({ userUid: uid });
  return cart?.items ?? [];
}

async function writeItems(db, uid, items, now) {
  await db
    .collection("carts")
    .updateOne(
      { userUid: uid },
      { $set: { items, updatedAt: now }, $setOnInsert: { createdAt: now } },
      { upsert: true },
    );
}

/**
 * What the shopper sees: { items, totals }. Each item has its quantity, the book (or null if it
 * is gone), availableQty (how many can be bought now) and lineTotalPaise. A book that is gone,
 * archived or sold out is marked unavailable and left out of the totals; a quantity above stock
 * is charged at the stock (availableQty), so the cart never promises more than the shelf holds.
 */
async function buildView(db, items) {
  const ids = items.map((item) => item.bookId);
  const books = ids.length
    ? await db.collection("books").find({ _id: { $in: ids } }, { projection: BOOK_FIELDS }).toArray()
    : [];
  const byId = new Map(books.map((book) => [String(book._id), book]));

  const lines = items.map(({ bookId, qty }) => {
    const book = byId.get(String(bookId)) ?? null;
    const unavailable = !book || !book.isActive || !(book.stock > 0);
    const availableQty = unavailable ? 0 : book.stock;
    const buyQty = Math.min(qty, availableQty);
    return {
      bookId: String(bookId),
      qty,
      unavailable,
      availableQty,
      book,
      lineTotalPaise: unavailable ? 0 : book.pricePaise * buyQty,
    };
  });

  const totals = computeTotals(
    lines
      .filter((line) => !line.unavailable)
      .map((line) => ({ pricePaise: line.book.pricePaise, qty: Math.min(line.qty, line.availableQty) })),
  );
  return { items: lines, totals };
}

async function getCart(db, uid) {
  return buildView(db, await readItems(db, uid));
}

/**
 * Put a book in the cart, or add more of it. The line is capped at the per-line maximum and at
 * the stock, so asking for too many gives the most that can be had. 404 for a book that does not
 * exist or is archived; 409 OUT_OF_STOCK for one that is sold out.
 */
async function addItem(db, uid, bookId, qty, { now = new Date() } = {}) {
  const oid = toObjectId(bookId);
  const book = oid && (await db.collection("books").findOne({ _id: oid, isActive: true }, { projection: BOOK_FIELDS }));
  if (!book) throw AppError.notFound("Book not found");
  if (!(book.stock > 0)) throw AppError.outOfStock("This book is sold out", { available: 0 });

  const items = await readItems(db, uid);
  const line = items.find((item) => item.bookId.equals(oid));
  const wanted = Math.min((line?.qty ?? 0) + qty, MAX_QTY_PER_LINE, book.stock);
  if (line) line.qty = wanted;
  else items.push({ bookId: oid, qty: wanted });

  await writeItems(db, uid, items, now);
  return buildView(db, items);
}

/** Set the quantity of a line that is already in the cart. 409 if the shelf holds fewer. */
async function setItemQty(db, uid, bookId, qty, { now = new Date() } = {}) {
  const oid = toObjectId(bookId);
  const items = await readItems(db, uid);
  const line = oid && items.find((item) => item.bookId.equals(oid));
  if (!line) throw AppError.notFound("That book is not in your cart");

  const book = await db.collection("books").findOne({ _id: oid, isActive: true }, { projection: BOOK_FIELDS });
  if (!book) throw AppError.notFound("Book not found");
  if (qty > book.stock) {
    throw AppError.outOfStock(book.stock > 0 ? `Only ${book.stock} in stock` : "This book is sold out", {
      available: book.stock,
    });
  }

  line.qty = qty;
  await writeItems(db, uid, items, now);
  return buildView(db, items);
}

/** Take a book out of the cart. Taking out one that is not there is not an error. */
async function removeItem(db, uid, bookId, { now = new Date() } = {}) {
  const oid = toObjectId(bookId);
  const items = (await readItems(db, uid)).filter((item) => !oid || !item.bookId.equals(oid));
  await writeItems(db, uid, items, now);
  return buildView(db, items);
}

/** Empty the cart (after an order is placed, or "Clear cart"). */
async function clearCart(db, uid, { now = new Date() } = {}) {
  await writeItems(db, uid, [], now);
  return buildView(db, []);
}

module.exports = { getCart, addItem, setItemQty, removeItem, clearCart };