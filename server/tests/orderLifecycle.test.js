import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import crypto from "node:crypto";
import { ObjectId } from "mongodb";
import { startTestDb, makeApp, bearer } from "./helpers.js";

// One shopper's order from the cart to delivery, through the real routes and a real (in-memory)
// database. The unit tests check each step alone; this checks that they fit together.

let ctx;
let app;
const alice = bearer("alice");
const admin = bearer("admin");
const SECRET = "cron-secret";
const address = { name: "Asha Rao", phone: "9876543210", line1: "12 Library Lane", city: "Pune", state: "Maharashtra", pincode: "411001" };

let issued = 0;
const razorpay = {
    configured: true,
    keyId: "rzp_test_abc",
    createOrder: async ({ amountPaise }) => ({ id: `order_${++issued}`, amountPaise, currency: "INR" }),
    verifySignature: ({ orderId, paymentId, signature }) => signature === sign(orderId, paymentId),
};
const sign = (orderId, paymentId) => crypto.createHmac("sha256", "s3cret").update(`${orderId}|${paymentId}`).digest("hex");

const makeBook = async (title, pricePaise, stock) => {
    const { insertedId } = await ctx.db.collection("books").insertOne({ title, authors: ["An Author"], category: "Fiction", coverUrl: "https://x.org/c.jpg", pricePaise, stock, isActive: true });
    return insertedId.toString();
};
const stockOf = async (id) => (await ctx.db.collection("books").findOne({ _id: new ObjectId(id) })).stock;
const stats = async () => (await request(app).get("/admin/stats").set(admin)).body;

beforeAll(async () => {
    ctx = await startTestDb();
    app = makeApp({ db: ctx.db, razorpay, cronSecret: SECRET });
}, 120000);
afterAll(async () => {
    if (ctx) await ctx.stop();
});
beforeEach(async () => {
    for (const name of ["carts", "books", "orders"]) await ctx.db.collection(name).deleteMany({});
});

describe("an order from cart to delivery", () => {
    it("is bought, paid, listed, shipped and delivered, and the shop's numbers follow", async () => {
        const dune = await makeBook("Dune", 60000, 10);
        const emma = await makeBook("Emma", 50000, 3);
        await request(app).post("/cart/items").set(alice).send({ bookId: dune, qty: 2 });
        await request(app).post("/cart/items").set(alice).send({ bookId: emma, qty: 1 });

        // checkout: the books are set aside, but nothing is an order yet
        const started = await request(app).post("/checkout").set(alice).send(address);
        expect(started.status).toBe(201);
        const { orderNumber, razorpayOrderId, amountPaise } = started.body;
        expect(amountPaise).toBe(170000); // 2 x 600 + 500, free shipping over 999
        expect(await stockOf(dune)).toBe(8);
        expect((await request(app).get("/orders").set(alice)).body.total).toBe(0);
        expect((await stats()).totals.revenuePaise).toBe(0);

        // payment: the order is paid, and the paid books leave the cart
        const paid = await request(app)
            .post("/checkout/verify")
            .set(alice)
            .send({ razorpayOrderId, razorpayPaymentId: "pay_1", razorpaySignature: sign(razorpayOrderId, "pay_1") });
        expect(paid.status).toBe(200);
        expect(paid.body.order).toMatchObject({ orderNumber, status: "paid" });
        expect((await request(app).get("/cart").set(alice)).body.items).toEqual([]);

        // the shopper sees it, and the admin sees it to ship
        const mine = await request(app).get("/orders").set(alice);
        expect(mine.body.orders.map((o) => [o.orderNumber, o.status])).toEqual([[orderNumber, "paid"]]);
        const toShip = await request(app).get("/admin/orders").query({ status: "paid" }).set(admin);
        expect(toShip.body.orders[0]).toMatchObject({ orderNumber, userUid: "u-alice", payment: { razorpayPaymentId: "pay_1" } });
        let numbers = await stats();
        expect(numbers.totals).toMatchObject({ revenuePaise: 170000, orders: 1, toShip: 1 });
        expect(numbers.topBooks[0]).toMatchObject({ title: "Dune", qty: 2 });

        // the admin moves it along, and the shopper sees each step
        expect((await request(app).patch(`/admin/orders/${orderNumber}`).set(admin).send({ status: "shipped" })).status).toBe(200);
        expect((await request(app).get(`/orders/${orderNumber}`).set(alice)).body.order.status).toBe("shipped");
        expect((await stats()).totals.toShip).toBe(0);
        await request(app).patch(`/admin/orders/${orderNumber}`).set(admin).send({ status: "delivered" });
        expect((await request(app).get(`/orders/${orderNumber}`).set(alice)).body.order.status).toBe("delivered");

        // nobody else can read it, and the stock stays taken
        expect((await request(app).get(`/orders/${orderNumber}`).set(admin)).status).toBe(404);
        expect(await stockOf(dune)).toBe(8);
    });

    it("gives the books back, and shows no order, when a checkout is abandoned", async () => {
        const dune = await makeBook("Dune", 60000, 5);
        await request(app).post("/cart/items").set(alice).send({ bookId: dune, qty: 2 });
        const { body } = await request(app).post("/checkout").set(alice).send(address);
        expect(await stockOf(dune)).toBe(3);

        // the 15 minutes run out; the daily cron cleans up
        await ctx.db.collection("orders").updateOne({ orderNumber: body.orderNumber }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
        const cron = await request(app).get("/cron/release-orders").set("Authorization", `Bearer ${SECRET}`);
        expect(cron.body).toEqual({ released: 1 });

        expect(await stockOf(dune)).toBe(5);
        expect((await request(app).get("/orders").set(alice)).body.total).toBe(0);
        expect((await stats()).totals).toMatchObject({ revenuePaise: 0, orders: 0, toShip: 0 });
        // the cart still has the books, so the shopper can try again
        expect((await request(app).get("/cart").set(alice)).body.items).toHaveLength(1);
    });
});
