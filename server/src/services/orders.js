const crypto = require("node:crypto");
const { AppError, ErrorCodes } = require("../errors");
const { ORDER_EXPIRY_MINUTES } = require("../constants");
const { getCart } = require("./cart");

// One document per order. Checkout makes it as "pending_payment", with the books' prices copied in
// (so a later price change never alters it) and the stock set aside until expiresAt:
//   { orderNumber, userUid, items: [{ bookId, title, authors, coverUrl, unitPricePaise, qty, lineTotalPaise }],
//     shippingAddress, totals, status, expiresAt, payment: { razorpayOrderId, razorpayPaymentId? },
//     paidAt?, createdAt }
//
// shortcut: stock is taken with one conditional update per book and put back by hand if a later
// step fails, not in a transaction. A crash in between can leave stock held until the order
// expires; move to a transaction (needs a replica set) if that ever matters.

const restoreStock = (db, items) =>
    Promise.all(items.map(({ bookId, qty }) => db.collection("books").updateOne({ _id: bookId }, { $inc: { stock: qty } })));

/**
 * Set the stock of every item aside, one book at a time. If a book has sold out in the meantime,
 * what was taken is put back and that item is returned; null means everything was taken.
 */
async function takeStock(db, items) {
    const taken = [];
    for (const item of items) {
        const { modifiedCount } = await db
            .collection("books")
            .updateOne({ _id: item.bookId, isActive: true, stock: { $gte: item.qty } }, { $inc: { stock: -item.qty } });
        if (modifiedCount !== 1) {
            await restoreStock(db, taken);
            return item;
        }
        taken.push(item);
    }
    return null;
}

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
 * Cancel every pending order whose time has run out and give its stock back. Returns how many
 * were cancelled. Orders that were paid a moment ago are left alone (releaseOrder checks).
 *
 * It runs whenever anyone starts a checkout, and from GET /cron/release-orders (a Vercel cron, see
 * vercel.json), so books held by an abandoned checkout come back.
 *
 * shortcut: Vercel's free plan runs a cron once a day, so between runs a held book can wait up to a
 * day if nobody starts a checkout; call the route from a more frequent scheduler if that matters.
 */
async function releaseExpiredOrders(db, { now = new Date() } = {}) {
    const expired = await db.collection("orders").find({ status: "pending_payment", expiresAt: { $lte: now } }).toArray();
    let released = 0;
    for (const order of expired) if (await releaseOrder(db, order, { now })) released += 1;
    return released;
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
    await releaseExpiredOrders(db, { now });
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

    // a book that sold out in the meantime undoes the rest
    const soldOut = await takeStock(db, items);
    if (soldOut) {
        throw AppError.outOfStock("Some books in your cart are no longer available in that quantity", {
            lines: [{ bookId: String(soldOut.bookId) }],
        });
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
        await restoreStock(db, items);
        throw error;
    }
}

/** An order as the shopper sees it: no payment ids, no user id. */
function publicOrder(order) {
    const { orderNumber, status, items, totals, shippingAddress, paidAt, createdAt } = order;
    return { orderNumber, status, items, totals, shippingAddress, paidAt, createdAt };
}

/**
 * The shopper has paid: check Razorpay's signature, mark the order paid and take the ordered books
 * out of the cart (books added since stay). Safe to call twice: a paid order is simply returned.
 * 400 PAYMENT_ERROR if the signature does not match; 404 if the user has no such order.
 * If the order was cancelled meanwhile (it ran out of time, or a newer checkout replaced it) the
 * stock is taken again; if the books have since sold out, the order stays cancelled and is marked
 * payment.refundNeeded, and the shopper gets a 409 saying they will be refunded.
 */
async function payOrder(db, razorpay, uid, { razorpayOrderId, razorpayPaymentId, razorpaySignature }, { now = new Date() } = {}) {
    if (!razorpay.verifySignature({ orderId: razorpayOrderId, paymentId: razorpayPaymentId, signature: razorpaySignature })) {
        throw new AppError("The payment could not be verified", 400, ErrorCodes.PAYMENT_ERROR);
    }
    const orders = db.collection("orders");
    const order = await orders.findOne({ userUid: uid, "payment.razorpayOrderId": razorpayOrderId });
    if (!order) throw AppError.notFound("Order not found");
    if (order.status !== "pending_payment" && order.status !== "cancelled") return publicOrder(order); // already paid (or beyond)

    if (order.status === "cancelled") {
        const soldOut = await takeStock(db, order.items);
        if (soldOut) {
            await orders.updateOne(
                { _id: order._id },
                { $set: { "payment.razorpayPaymentId": razorpayPaymentId, "payment.refundNeeded": true, updatedAt: now } },
            );
            throw AppError.conflict("Your order timed out and some books have sold out since. Your payment will be refunded.");
        }
    }

    const paid = {
        status: "paid",
        paidAt: now,
        updatedAt: now,
        "payment.razorpayPaymentId": razorpayPaymentId,
    };
    const { modifiedCount } = await orders.updateOne({ _id: order._id, status: { $in: ["pending_payment", "cancelled"] } }, { $set: paid });
    if (modifiedCount !== 1) {
        // someone else (a double click, a second tab) paid it a moment ago
        if (order.status === "cancelled") await restoreStock(db, order.items);
        return publicOrder(await orders.findOne({ _id: order._id }));
    }
    await db.collection("carts").updateOne({ userUid: uid }, { $pull: { items: { bookId: { $in: order.items.map((item) => item.bookId) } } }, $set: { updatedAt: now } });
    return publicOrder({ ...order, ...paid, status: "paid" });
}

// The shopper's own orders are the ones that were paid; a pending or cancelled checkout is not an order yet.
const PAID_STATUSES = ["paid", "shipped", "delivered"];

/**
 * One page of the user's paid orders, newest first: { orders, total, page, limit, totalPages }.
 * Each order is the shopper's view (see publicOrder).
 */
async function listOrders(db, uid, { page, limit }) {
    const filter = { userUid: uid, status: { $in: PAID_STATUSES } };
    const orders = db.collection("orders");
    const [found, total] = await Promise.all([
        orders
            .find(filter)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .toArray(),
        orders.countDocuments(filter),
    ]);
    return { orders: found.map(publicOrder), total, page, limit, totalPages: Math.ceil(total / limit) };
}

/** One of the user's paid orders by its number (any case). 404 if it is not theirs, or not paid. */
async function getOrder(db, uid, orderNumber) {
    const order = await db
        .collection("orders")
        .findOne({ userUid: uid, orderNumber: orderNumber.toUpperCase(), status: { $in: PAID_STATUSES } });
    if (!order) throw AppError.notFound("Order not found");
    return publicOrder(order);
}

module.exports = { createOrder, releaseOrder, releaseExpiredOrders, payOrder, publicOrder, listOrders, getOrder };