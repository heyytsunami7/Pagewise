import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import { createRequire } from "node:module";
import { startTestDb } from "./helpers.js";

const require = createRequire(import.meta.url);
const { createOrder, releaseOrder, releaseExpiredOrders } = require("../src/services/orders");
const { addItem } = require("../src/services/cart");
const { AppError } = require("../src/errors");

let ctx;
const address = { name: "Asha Rao", phone: "9876543210", line1: "12 Library Lane", city: "Pune", state: "Maharashtra", pincode: "411001" };
const now = new Date("2026-12-18T10:00:00Z");

const makeBook = async (over = {}) => {
    const { insertedId } = await ctx.db.collection("books").insertOne({
        title: "A Book",
        authors: ["An Author"],
        category: "Fiction",
        coverUrl: "https://x.org/c.jpg",
        pricePaise: 30000,
        stock: 20,
        isActive: true,
        ...over,
    });
    return insertedId;
};
const stockOf = async (id) => (await ctx.db.collection("books").findOne({ _id: id })).stock;
const razorpayThatSays = (id = "order_9A") => ({
    createOrder: vi.fn(async ({ amountPaise }) => ({ id, amountPaise, currency: "INR" })),
});

beforeAll(async () => {
    ctx = await startTestDb();
}, 120000);
afterAll(async () => {
    if (ctx) await ctx.stop();
});
beforeEach(async () => {
    for (const name of ["carts", "books", "orders"]) await ctx.db.collection(name).deleteMany({});
});

describe("createOrder", () => {
    it("saves a pending order with the books' prices copied in, and sets the stock aside", async () => {
        const a = await makeBook({ title: "Dune", pricePaise: 30000, stock: 10 });
        const b = await makeBook({ title: "Emma", pricePaise: 20000, stock: 5 });
        await addItem(ctx.db, "u1", String(a), 2);
        await addItem(ctx.db, "u1", String(b), 1);
        const razorpay = razorpayThatSays();

        const result = await createOrder(ctx.db, razorpay, "u1", address, { now });

        expect(result.orderNumber).toMatch(/^BS-[0-9A-F]{8}$/);
        expect(result).toMatchObject({ razorpayOrderId: "order_9A", amountPaise: 84900, currency: "INR" });
        expect(result.expiresAt).toEqual(new Date("2026-12-18T10:15:00Z"));
        expect(razorpay.createOrder).toHaveBeenCalledWith({ amountPaise: 84900, receipt: result.orderNumber });

        const order = await ctx.db.collection("orders").findOne({ orderNumber: result.orderNumber });
        expect(order).toMatchObject({
            userUid: "u1",
            status: "pending_payment",
            shippingAddress: address,
            payment: { razorpayOrderId: "order_9A" },
            totals: { itemCount: 3, subtotalPaise: 80000, shippingPaise: 4900, totalPaise: 84900 },
        });
        expect(order.items).toEqual([
            { bookId: a, title: "Dune", authors: ["An Author"], coverUrl: "https://x.org/c.jpg", unitPricePaise: 30000, qty: 2, lineTotalPaise: 60000 },
            { bookId: b, title: "Emma", authors: ["An Author"], coverUrl: "https://x.org/c.jpg", unitPricePaise: 20000, qty: 1, lineTotalPaise: 20000 },
        ]);
        expect(await stockOf(a)).toBe(8);
        expect(await stockOf(b)).toBe(4);
    });

    it("charges shipping when the cart is under the free-shipping line", async () => {
        const a = await makeBook({ pricePaise: 30000 });
        await addItem(ctx.db, "u1", String(a), 1);
        const razorpay = razorpayThatSays();
        await createOrder(ctx.db, razorpay, "u1", address, { now });
        expect(razorpay.createOrder.mock.calls[0][0].amountPaise).toBe(34900);
    });

    it("leaves the cart as it is until the payment goes through", async () => {
        const a = await makeBook();
        await addItem(ctx.db, "u1", String(a), 2);
        await createOrder(ctx.db, razorpayThatSays(), "u1", address, { now });
        expect((await ctx.db.collection("carts").findOne({ userUid: "u1" })).items).toHaveLength(1);
    });

    it("refuses an empty cart", async () => {
        const razorpay = razorpayThatSays();
        await expect(createOrder(ctx.db, razorpay, "u1", address, { now })).rejects.toMatchObject({ statusCode: 400 });
        expect(razorpay.createOrder).not.toHaveBeenCalled();
    });

    it("refuses with 409 when a book sold out or the shelf holds fewer, and touches nothing", async () => {
        const a = await makeBook({ stock: 10 });
        const b = await makeBook({ stock: 10 });
        await addItem(ctx.db, "u1", String(a), 3);
        await addItem(ctx.db, "u1", String(b), 4);
        await ctx.db.collection("books").updateOne({ _id: b }, { $set: { stock: 2 } });
        const razorpay = razorpayThatSays();

        await expect(createOrder(ctx.db, razorpay, "u1", address, { now })).rejects.toMatchObject({
            statusCode: 409,
            code: "OUT_OF_STOCK",
            details: { lines: [{ bookId: String(b), availableQty: 2 }] },
        });
        expect(await stockOf(a)).toBe(10);
        expect(await stockOf(b)).toBe(2);
        expect(await ctx.db.collection("orders").countDocuments()).toBe(0);
        expect(razorpay.createOrder).not.toHaveBeenCalled();
    });

    it("puts the stock back and saves no order when Razorpay fails", async () => {
        const a = await makeBook({ stock: 10 });
        await addItem(ctx.db, "u1", String(a), 3);
        const razorpay = { createOrder: vi.fn().mockRejectedValue(AppError.payment("down")) };

        await expect(createOrder(ctx.db, razorpay, "u1", address, { now })).rejects.toMatchObject({ statusCode: 502 });
        expect(await stockOf(a)).toBe(10);
        expect(await ctx.db.collection("orders").countDocuments()).toBe(0);
    });

    it("cancels the user's earlier pending order and gives its stock back, so starting again holds the books once", async () => {
        const a = await makeBook({ stock: 10 });
        await addItem(ctx.db, "u1", String(a), 3);
        const first = await createOrder(ctx.db, razorpayThatSays("order_1"), "u1", address, { now });
        expect(await stockOf(a)).toBe(7);

        const second = await createOrder(ctx.db, razorpayThatSays("order_2"), "u1", address, { now });
        expect(await stockOf(a)).toBe(7);
        const orders = await ctx.db.collection("orders").find({}).sort({ createdAt: 1 }).toArray();
        expect(orders.map((o) => [o.orderNumber, o.status])).toEqual(
            expect.arrayContaining([
                [first.orderNumber, "cancelled"],
                [second.orderNumber, "pending_payment"],
            ]),
        );
    });

    it("leaves other people's pending orders alone", async () => {
        const a = await makeBook({ stock: 10 });
        await addItem(ctx.db, "u1", String(a), 2);
        await addItem(ctx.db, "u2", String(a), 2);
        const theirs = await createOrder(ctx.db, razorpayThatSays("order_u1"), "u1", address, { now });
        await createOrder(ctx.db, razorpayThatSays("order_u2"), "u2", address, { now });
        expect((await ctx.db.collection("orders").findOne({ orderNumber: theirs.orderNumber })).status).toBe("pending_payment");
        expect(await stockOf(a)).toBe(6);
    });
});

describe("releaseOrder", () => {
    const pendingOrder = async () => {
        const a = await makeBook({ stock: 10 });
        await addItem(ctx.db, "u1", String(a), 3);
        const { orderNumber } = await createOrder(ctx.db, razorpayThatSays(), "u1", address, { now });
        return { a, order: await ctx.db.collection("orders").findOne({ orderNumber }) };
    };

    it("cancels a pending order and puts its stock back, once", async () => {
        const { a, order } = await pendingOrder();
        expect(await releaseOrder(ctx.db, order, { now })).toBe(true);
        expect(await releaseOrder(ctx.db, order, { now })).toBe(false);
        expect(await stockOf(a)).toBe(10);
        expect((await ctx.db.collection("orders").findOne({ _id: order._id })).status).toBe("cancelled");
    });

    it("does nothing to an order that has been paid", async () => {
        const { a, order } = await pendingOrder();
        await ctx.db.collection("orders").updateOne({ _id: order._id }, { $set: { status: "paid" } });
        expect(await releaseOrder(ctx.db, order, { now })).toBe(false);
        expect(await stockOf(a)).toBe(7);
    });
});

describe("payOrder", () => {
    const { payOrder } = require("../src/services/orders");
    const { createRazorpay } = require("../src/services/razorpay");
    const crypto = require("node:crypto");
    const real = createRazorpay({ keyId: "rzp_test_abc", keySecret: "s3cret" });
    const confirmation = (orderId = "order_9A", paymentId = "pay_7Z") => ({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: crypto.createHmac("sha256", "s3cret").update(`${orderId}|${paymentId}`).digest("hex"),
    });
    const later = new Date("2026-12-18T10:05:00Z");

    const checkout = async (qty = 3, stock = 10) => {
        const a = await makeBook({ stock });
        await addItem(ctx.db, "u1", String(a), qty);
        const started = await createOrder(ctx.db, razorpayThatSays(), "u1", address, { now });
        return { a, started };
    };

    it("marks the order paid, keeps the stock taken and takes those books out of the cart", async () => {
        const { a, started } = await checkout(3);
        const other = await makeBook({ title: "Added later" });
        await addItem(ctx.db, "u1", String(other), 1);

        const order = await payOrder(ctx.db, real, "u1", confirmation(), { now: later });

        expect(order).toMatchObject({ orderNumber: started.orderNumber, status: "paid", paidAt: later });
        expect(order.items).toHaveLength(1);
        expect(order).not.toHaveProperty("payment");
        expect(order).not.toHaveProperty("userUid");
        const saved = await ctx.db.collection("orders").findOne({ orderNumber: started.orderNumber });
        expect(saved).toMatchObject({ status: "paid", payment: { razorpayOrderId: "order_9A", razorpayPaymentId: "pay_7Z" } });
        expect(await stockOf(a)).toBe(7);
        const cart = await ctx.db.collection("carts").findOne({ userUid: "u1" });
        expect(cart.items.map((item) => String(item.bookId))).toEqual([String(other)]);
    });

    it("is safe to call twice: the second time just returns the paid order", async () => {
        const { a } = await checkout(3);
        await payOrder(ctx.db, real, "u1", confirmation(), { now: later });
        const again = await payOrder(ctx.db, real, "u1", confirmation(), { now: new Date("2026-12-18T11:00:00Z") });
        expect(again).toMatchObject({ status: "paid", paidAt: later });
        expect(await stockOf(a)).toBe(7);
    });

    it("rejects a signature that does not match, and changes nothing", async () => {
        const { a, started } = await checkout(3);
        const forged = { ...confirmation(), razorpaySignature: "0".repeat(64) };
        await expect(payOrder(ctx.db, real, "u1", forged, { now: later })).rejects.toMatchObject({ statusCode: 400, code: "PAYMENT_ERROR" });
        expect((await ctx.db.collection("orders").findOne({ orderNumber: started.orderNumber })).status).toBe("pending_payment");
        expect(await stockOf(a)).toBe(7);
    });

    it("will not pay someone else's order, or one that does not exist", async () => {
        await checkout(3);
        await expect(payOrder(ctx.db, real, "u2", confirmation(), { now: later })).rejects.toMatchObject({ statusCode: 404 });
        await expect(payOrder(ctx.db, real, "u1", confirmation("order_nope"), { now: later })).rejects.toMatchObject({ statusCode: 404 });
    });

    it("takes the stock again for an order that was cancelled while the shopper was paying", async () => {
        const { a, started } = await checkout(3);
        await releaseOrder(ctx.db, await ctx.db.collection("orders").findOne({ orderNumber: started.orderNumber }), { now });
        expect(await stockOf(a)).toBe(10);

        const order = await payOrder(ctx.db, real, "u1", confirmation(), { now: later });

        expect(order.status).toBe("paid");
        expect(await stockOf(a)).toBe(7);
    });

    it("keeps a late order cancelled and marks it for refund when the books have sold out", async () => {
        const { a, started } = await checkout(3);
        await releaseOrder(ctx.db, await ctx.db.collection("orders").findOne({ orderNumber: started.orderNumber }), { now });
        await ctx.db.collection("books").updateOne({ _id: a }, { $set: { stock: 1 } });

        await expect(payOrder(ctx.db, real, "u1", confirmation(), { now: later })).rejects.toMatchObject({ statusCode: 409 });

        const saved = await ctx.db.collection("orders").findOne({ orderNumber: started.orderNumber });
        expect(saved).toMatchObject({ status: "cancelled", payment: { razorpayPaymentId: "pay_7Z", refundNeeded: true } });
        expect(await stockOf(a)).toBe(1);
    });
});

describe("releaseExpiredOrders", () => {
    const afterExpiry = new Date("2026-12-18T10:15:00Z"); // exactly 15 minutes after `now`
    const startFor = async (uid, stock = 10, qty = 3) => {
        const a = await makeBook({ stock });
        await addItem(ctx.db, uid, String(a), qty);
        await createOrder(ctx.db, razorpayThatSays(`order_${uid}`), uid, address, { now });
        return a;
    };

    it("cancels pending orders that have run out of time and gives their stock back", async () => {
        const a = await startFor("u1");
        expect(await stockOf(a)).toBe(7);
        expect(await releaseExpiredOrders(ctx.db, { now: afterExpiry })).toBe(1);
        expect(await stockOf(a)).toBe(10);
        expect((await ctx.db.collection("orders").findOne({})).status).toBe("cancelled");
    });

    it("leaves orders that still have time, and orders that were paid", async () => {
        const waiting = await startFor("u1");
        const paid = await startFor("u2");
        await ctx.db.collection("orders").updateOne({ userUid: "u2" }, { $set: { status: "paid" } });
        expect(await releaseExpiredOrders(ctx.db, { now: new Date("2026-12-18T10:14:59Z") })).toBe(0);
        expect(await releaseExpiredOrders(ctx.db, { now: afterExpiry })).toBe(1);
        expect(await stockOf(waiting)).toBe(10);
        expect(await stockOf(paid)).toBe(7);
    });

    it("runs whenever someone starts a checkout, so a stale hold does not keep a book off the shelf", async () => {
        const a = await makeBook({ stock: 3 });
        await addItem(ctx.db, "u1", String(a), 3);
        await createOrder(ctx.db, razorpayThatSays("order_u1"), "u1", address, { now });
        expect(await stockOf(a)).toBe(0);

        // u2 put the book in the cart before it ran out
        await ctx.db.collection("carts").insertOne({ userUid: "u2", items: [{ bookId: a, qty: 1 }] });
        await expect(createOrder(ctx.db, razorpayThatSays("order_u2"), "u2", address, { now })).rejects.toMatchObject({ statusCode: 409 });

        // u1's time runs out, so u2 can buy
        const result = await createOrder(ctx.db, razorpayThatSays("order_u2"), "u2", address, { now: afterExpiry });
        expect(result.razorpayOrderId).toBe("order_u2");
        expect(await stockOf(a)).toBe(2);
    });
});