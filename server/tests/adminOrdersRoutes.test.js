import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import { startTestDb, makeApp, bearer } from "./helpers.js";

let ctx;
let app;
const alice = bearer("alice");
const admin = bearer("admin");

let counter = 0;
const insertOrder = (over = {}) => {
    const n = (++counter).toString(16).toUpperCase().padStart(8, "0");
    return ctx.db.collection("orders").insertOne({
        orderNumber: `BS-${n}`,
        userUid: "u-alice",
        status: "paid",
        items: [{ bookId: "b1", title: "Dune", authors: ["Frank Herbert"], coverUrl: "https://x.org/c.jpg", unitPricePaise: 30000, qty: 1, lineTotalPaise: 30000 }],
        shippingAddress: { name: "Asha Rao", phone: "9876543210", line1: "12 Library Lane", city: "Pune", state: "Maharashtra", pincode: "411001" },
        totals: { itemCount: 1, subtotalPaise: 30000, shippingPaise: 4900, totalPaise: 34900, freeShippingRemainingPaise: 69900 },
        payment: { razorpayOrderId: `order_${n}`, razorpayPaymentId: `pay_${n}` },
        createdAt: new Date(2026, 11, counter),
        paidAt: new Date(2026, 11, counter),
        ...over,
    });
};
const stored = (orderNumber) => ctx.db.collection("orders").findOne({ orderNumber });

beforeAll(async () => {
    ctx = await startTestDb();
    app = makeApp({ db: ctx.db });
}, 120000);
afterAll(async () => {
    if (ctx) await ctx.stop();
});
beforeEach(async () => {
    counter = 0;
    await ctx.db.collection("orders").deleteMany({});
});

describe("admin orders: access", () => {
    it("needs a login, and an admin", async () => {
        expect((await request(app).get("/admin/orders")).status).toBe(401);
        expect((await request(app).get("/admin/orders").set(alice)).status).toBe(403);
        expect((await request(app).patch("/admin/orders/BS-00000001").set(alice).send({ status: "shipped" })).status).toBe(403);
    });
});

describe("GET /admin/orders", () => {
    it("lists every paid order, newest first, with who bought it and the payment ids", async () => {
        await insertOrder();
        await insertOrder({ status: "shipped" });
        await insertOrder({ userUid: "u-someone-else", status: "delivered" });
        await insertOrder({ status: "pending_payment" });
        await insertOrder({ status: "cancelled" });

        const res = await request(app).get("/admin/orders").set(admin);

        expect(res.status).toBe(200);
        expect(res.body).toMatchObject({ total: 3, page: 1, limit: 20, totalPages: 1 });
        expect(res.body.orders.map((o) => o.status)).toEqual(["delivered", "shipped", "paid"]);
        expect(res.body.orders[0]).toMatchObject({ userUid: "u-someone-else", payment: { razorpayPaymentId: "pay_00000003" }, shippingAddress: { name: "Asha Rao" } });
    });

    it("filters by status, and refund shows the cancelled orders that were paid for", async () => {
        await insertOrder();
        await insertOrder({ status: "shipped" });
        await insertOrder({ status: "cancelled", payment: { razorpayOrderId: "order_x", razorpayPaymentId: "pay_x", refundNeeded: true } });
        await insertOrder({ status: "cancelled" }); // timed out unpaid: nothing to refund

        const shipped = await request(app).get("/admin/orders").query({ status: "shipped" }).set(admin);
        expect(shipped.body.orders.map((o) => o.status)).toEqual(["shipped"]);

        const cancelled = await request(app).get("/admin/orders").query({ status: "refund" }).set(admin);
        expect(cancelled.body.orders).toHaveLength(1);
        expect(cancelled.body.orders[0].payment.refundNeeded).toBe(true);
    });

    it("pages through the list", async () => {
        for (let i = 0; i < 5; i++) await insertOrder();
        const res = await request(app).get("/admin/orders").query({ page: 3, limit: 2 }).set(admin);
        expect(res.body).toMatchObject({ total: 5, page: 3, limit: 2, totalPages: 3 });
        expect(res.body.orders).toHaveLength(1);
    });

    it("rejects a bad query", async () => {
        const res = await request(app).get("/admin/orders").query({ status: "pending_payment" }).set(admin);
        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe("VALIDATION_ERROR");
    });
});

describe("PATCH /admin/orders/:orderNumber", () => {
    it("ships a paid order, then delivers it, stamping the time of each", async () => {
        await insertOrder({ orderNumber: "BS-1A2B3C4D" });

        const shipped = await request(app).patch("/admin/orders/BS-1A2B3C4D").set(admin).send({ status: "shipped" });
        expect(shipped.status).toBe(200);
        expect(shipped.body.order).toMatchObject({ orderNumber: "BS-1A2B3C4D", status: "shipped" });
        expect((await stored("BS-1A2B3C4D")).shippedAt).toBeInstanceOf(Date);

        const delivered = await request(app).patch("/admin/orders/bs-1a2b3c4d").set(admin).send({ status: "delivered" });
        expect(delivered.body.order.status).toBe("delivered");
        expect((await stored("BS-1A2B3C4D")).deliveredAt).toBeInstanceOf(Date);
    });

    it("moves one step at a time: no skipping, no going back, no repeating", async () => {
        await insertOrder({ orderNumber: "BS-AAAAAAAA" });
        await insertOrder({ orderNumber: "BS-BBBBBBBB", status: "delivered" });

        const skip = await request(app).patch("/admin/orders/BS-AAAAAAAA").set(admin).send({ status: "delivered" });
        expect(skip.status).toBe(409);
        expect(skip.body.error.code).toBe("CONFLICT");
        expect((await stored("BS-AAAAAAAA")).status).toBe("paid");

        for (const status of ["shipped", "delivered"]) {
            expect((await request(app).patch("/admin/orders/BS-BBBBBBBB").set(admin).send({ status })).status).toBe(409);
        }
        expect((await stored("BS-BBBBBBBB")).status).toBe("delivered");
    });

    it("will not ship an order that was never paid for, or was cancelled", async () => {
        await insertOrder({ orderNumber: "BS-CCCCCCCC", status: "pending_payment" });
        await insertOrder({ orderNumber: "BS-DDDDDDDD", status: "cancelled" });
        for (const number of ["BS-CCCCCCCC", "BS-DDDDDDDD"]) {
            expect((await request(app).patch(`/admin/orders/${number}`).set(admin).send({ status: "shipped" })).status).toBe(409);
        }
        expect((await stored("BS-CCCCCCCC")).status).toBe("pending_payment");
    });

    it("says 404 for an order that does not exist", async () => {
        const res = await request(app).patch("/admin/orders/BS-FFFFFFFF").set(admin).send({ status: "shipped" });
        expect(res.status).toBe(404);
    });

    it("says 400 for a bad number or a bad body, and changes nothing else", async () => {
        await insertOrder({ orderNumber: "BS-AAAAAAAA" });
        expect((await request(app).patch("/admin/orders/nope").set(admin).send({ status: "shipped" })).status).toBe(400);
        for (const body of [{}, { status: "paid" }, { status: "shipped", totals: { totalPaise: 1 } }]) {
            expect((await request(app).patch("/admin/orders/BS-AAAAAAAA").set(admin).send(body)).status).toBe(400);
        }
        expect((await stored("BS-AAAAAAAA")).status).toBe("paid");
    });

    it("lets only one of two simultaneous requests through", async () => {
        await insertOrder({ orderNumber: "BS-AAAAAAAA" });
        const results = await Promise.all([1, 2].map(() => request(app).patch("/admin/orders/BS-AAAAAAAA").set(admin).send({ status: "shipped" })));
        expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    });
});