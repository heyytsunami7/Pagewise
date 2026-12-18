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
        payment: { razorpayOrderId: `order_${n}`, razorpayPaymentId: "pay_secret" },
        createdAt: new Date(2026, 11, counter),
        paidAt: new Date(2026, 11, counter),
        ...over,
    });
};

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

describe("orders routes: access", () => {
    it("need a login", async () => {
        expect((await request(app).get("/orders")).status).toBe(401);
        expect((await request(app).get("/orders/BS-1A2B3C4D")).status).toBe(401);
    });
});

describe("GET /orders", () => {
    it("lists the user's paid orders, newest first, in the shopper's view", async () => {
        await insertOrder();
        await insertOrder();
        await insertOrder({ status: "shipped" });

        const res = await request(app).get("/orders").set(alice);

        expect(res.status).toBe(200);
        expect(res.body).toMatchObject({ total: 3, page: 1, limit: 10, totalPages: 1 });
        expect(res.body.orders.map((o) => o.status)).toEqual(["shipped", "paid", "paid"]);
        const [first] = res.body.orders;
        expect(first).toMatchObject({ totals: { totalPaise: 34900 }, shippingAddress: { name: "Asha Rao" } });
        expect(first.items[0]).toMatchObject({ title: "Dune", qty: 1 });
        expect(first).not.toHaveProperty("payment");
        expect(first).not.toHaveProperty("userUid");
        expect(JSON.stringify(res.body)).not.toContain("pay_secret");
    });

    it("leaves out orders that were never paid, and other people's orders", async () => {
        await insertOrder();
        await insertOrder({ status: "pending_payment" });
        await insertOrder({ status: "cancelled" });
        await insertOrder({ userUid: "u-someone-else" });
        const res = await request(app).get("/orders").set(alice);
        expect(res.body.total).toBe(1);
        expect(res.body.orders).toHaveLength(1);
    });

    it("pages through the list", async () => {
        for (let i = 0; i < 5; i++) await insertOrder();
        const second = await request(app).get("/orders").query({ page: 2, limit: 2 }).set(alice);
        expect(second.body).toMatchObject({ total: 5, page: 2, limit: 2, totalPages: 3 });
        expect(second.body.orders).toHaveLength(2);
        const last = await request(app).get("/orders").query({ page: 3, limit: 2 }).set(alice);
        expect(last.body.orders).toHaveLength(1);
        const beyond = await request(app).get("/orders").query({ page: 9, limit: 2 }).set(alice);
        expect(beyond.body.orders).toEqual([]);
    });

    it("answers an empty list for someone with no orders", async () => {
        const res = await request(app).get("/orders").set(alice);
        expect(res.body).toEqual({ orders: [], total: 0, page: 1, limit: 10, totalPages: 0 });
    });

    it("rejects a bad query with field errors", async () => {
        const res = await request(app).get("/orders").query({ page: "0", status: "paid" }).set(alice);
        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe("VALIDATION_ERROR");
    });
});

describe("GET /orders/:orderNumber", () => {
    it("gives the user's order, whatever the case of the number", async () => {
        await insertOrder({ orderNumber: "BS-1A2B3C4D" });
        for (const number of ["BS-1A2B3C4D", "bs-1a2b3c4d"]) {
            const res = await request(app).get(`/orders/${number}`).set(alice);
            expect(res.status).toBe(200);
            expect(res.body.order).toMatchObject({ orderNumber: "BS-1A2B3C4D", status: "paid" });
            expect(res.body.order).not.toHaveProperty("payment");
        }
    });

    it("says 404 for someone else's order, an unpaid one, or one that does not exist", async () => {
        await insertOrder({ orderNumber: "BS-AAAAAAAA", userUid: "u-someone-else" });
        await insertOrder({ orderNumber: "BS-BBBBBBBB", status: "pending_payment" });
        for (const number of ["BS-AAAAAAAA", "BS-BBBBBBBB", "BS-CCCCCCCC"]) {
            expect((await request(app).get(`/orders/${number}`).set(alice)).status).toBe(404);
        }
        // an admin sees only their own orders here too
        expect((await request(app).get("/orders/BS-AAAAAAAA").set(admin)).status).toBe(404);
    });

    it("says 400 for something that is not an order number", async () => {
        const res = await request(app).get("/orders/not-an-order").set(alice);
        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe("VALIDATION_ERROR");
    });
});