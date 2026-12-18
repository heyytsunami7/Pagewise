const { AppError } = require("../errors");
const { publicOrder } = require("./orders");

const PAID_STATUSES = ["paid", "shipped", "delivered"];
// An order moves one step at a time: what it must be now, to become the new status.
const FROM = { shipped: "paid", delivered: "shipped" };

/** An order as the admin sees it: the shopper's view plus who bought it and the payment ids. */
function adminOrder(order) {
    return { ...publicOrder(order), userUid: order.userUid, payment: order.payment, shippedAt: order.shippedAt, deliveredAt: order.deliveredAt };
}

/** One page of orders, newest first: { orders, total, page, limit, totalPages }. */
async function listAdminOrders(db, { page, limit, status }) {
    const filter =
        status === "refund"
            ? { status: "cancelled", "payment.refundNeeded": true }
            : { status: status === "all" ? { $in: PAID_STATUSES } : status };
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
    return { orders: found.map(adminOrder), total, page, limit, totalPages: Math.ceil(total / limit) };
}

/**
 * Move an order one step on: paid -> shipped -> delivered. 404 if there is no such order;
 * 409 if it is not at the step before (skipping a step, going back, or an order never paid for).
 */
async function setOrderStatus(db, orderNumber, status, { now = new Date() } = {}) {
    const orders = db.collection("orders");
    const number = orderNumber.toUpperCase();
    const stamp = status === "shipped" ? "shippedAt" : "deliveredAt";
    // the status is checked in the same update, so two admins clicking at once cannot both win
    const updated = await orders.findOneAndUpdate(
        { orderNumber: number, status: FROM[status] },
        { $set: { status, [stamp]: now, updatedAt: now } },
        { returnDocument: "after" },
    );
    if (updated) return adminOrder(updated);
    const order = await orders.findOne({ orderNumber: number });
    if (!order) throw AppError.notFound("Order not found");
    throw AppError.conflict(`This order is ${order.status.replace("_", " ")}, so it cannot be marked ${status}`);
}

module.exports = { listAdminOrders, setOrderStatus, adminOrder };