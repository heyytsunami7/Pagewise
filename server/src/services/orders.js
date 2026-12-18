const crypto = require("node:crypto");
const { AppError } = require("../errors");
const { ORDER_EXPIRY_MINUTES } = require("../constants");
const { getCart } = require("./cart");

// One document per order. Checkout makes it as "pending_payment", with the books' prices copied in
// (so a later price change never alters it) and the stock set aside until expiresAt:
//   { orderNumber, userUid, items: [{ bookId, title, authors, coverUrl, unitPricePaise, qty, lineTotalPaise }],
//     shippingAddress, totals, status, expiresAt, payment: { razorpayOrderId }, createdAt }
//
// shortcut: stock is taken with one conditional update per book and put back by hand if a later
// step fails, not in a transaction. A crash in between can leave stock held until the order
// expires; move to a transaction (needs a replica set) if that ever matters.

const restoreStock = (db, items) =>
    Promise.all(items.map(({ bookId, qty }) => db.collection("books").updateOne({ _id: bookId }, { $inc: { stock: qty } })));

/**
 * Cancel an order that is still waiting for payment and give its stock back. Does nothing, and
 * returns false, if the order is no longer pending (paid, or already cancelled), so the stock is
 * never given back twice.
 */
async function releaseOrder(db, order, { now = new Date() } = {}) {
    const { modifiedCount } = await db
        .collection("orders")
        .updateOne({ _id: order._id, status: "pending_payment" }, { $set: { status: "cancelled", cancelledAt: now, updatedAt: now } });
    if (modifiedCount !== 1) return false;
    await restoreStock(db, order.items);
    return true;
}

/**
 * Start checkout for the user's cart: set the stock aside, ask Razorpay for a payment order and
 * save a pending order. Any pending order the user already has is cancelled first, so starting
 * again never holds the same books twice.
 * 400 for an empty cart; 409 OUT_OF_STOCK (details.lines) if a book is gone or the shelf holds
 * fewer than the cart asks for. The cart itself is left alone until the payment goes through.
 * Returns { orderNumber, razorpayOrderId, amountPaise, currency, expiresAt }.
 */
async function createOrder(db, razorpay, uid, shippingAddress, { now = new Date() } = {}) {
    const pending = await db.collection("orders").find({ userUid: uid, status: "pending_payment" }).toArray();
    for (const order of pending) await releaseOrder(db, order, { now });

    const cart = await getCart(db, uid);
    if (cart.items.length === 0) throw AppError.badRequest("Your cart is empty");
    const short = cart.items.filter((line) => line.unavailable || line.qty > line.availableQty);
    if (short.length > 0) {
        throw AppError.outOfStock("Some books in your cart are no longer available in that quantity", {
            lines: short.map((line) => ({ bookId: line.bookId, availableQty: line.availableQty })),
        });
    }

    const items = cart.items.map(({ book, qty }) => ({
        bookId: book._id,
        title: book.title,
        authors: book.authors,
        coverUrl: book.coverUrl,
        unitPricePaise: book.pricePaise,
        qty,
        lineTotalPaise: book.pricePaise * qty,
    }));

    // set the stock aside, one book at a time; a book that sold out in the meantime undoes the rest
    const taken = [];
    for (const item of items) {
        const { modifiedCount } = await db
            .collection("books")
            .updateOne({ _id: item.bookId, isActive: true, stock: { $gte: item.qty } }, { $inc: { stock: -item.qty } });
        if (modifiedCount !== 1) {
            await restoreStock(db, taken);
            throw AppError.outOfStock("Some books in your cart are no longer available in that quantity", {
                lines: [{ bookId: String(item.bookId) }],
            });
        }
        taken.push(item);
    }

    try {
        // shortcut: a random 8-character code; a clash (1 in 4 billion) fails on the unique index and the shopper tries again
        const orderNumber = `BS-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
        const payment = await razorpay.createOrder({ amountPaise: cart.totals.totalPaise, receipt: orderNumber });
        const expiresAt = new Date(now.getTime() + ORDER_EXPIRY_MINUTES * 60 * 1000);
        await db.collection("orders").insertOne({
            orderNumber,
            userUid: uid,
            items,
            shippingAddress,
            totals: cart.totals,
            status: "pending_payment",
            expiresAt,
            payment: { razorpayOrderId: payment.id },
            createdAt: now,
            updatedAt: now,
        });
        return { orderNumber, razorpayOrderId: payment.id, amountPaise: payment.amountPaise, currency: payment.currency, expiresAt };
    } catch (error) {
        await restoreStock(db, taken);
        throw error;
    }
}

module.exports = { createOrder, releaseOrder };