import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import request from "supertest";
import crypto from "node:crypto";
import { createRequire } from "node:module";
import { startTestDb, makeApp, bearer } from "./helpers.js";

const { AppError } = createRequire(import.meta.url)("../src/errors");

let ctx;
const alice = bearer("alice");
const address = { name: "Asha Rao", phone: "9876543210", line1: "12 Library Lane", city: "Pune", state: "Maharashtra", pincode: "411001" };

const confirm = (orderId = "order_9A", paymentId = "pay_7Z", secret = "s3cret") => ({
    razorpayOrderId: orderId,
    razorpayPaymentId: paymentId,
    razorpaySignature: crypto.createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex"),
});

const razorpay = (over = {}) => ({
    configured: true,
    keyId: "rzp_test_abc",
    verifySignature: ({ orderId, paymentId, signature }) => signature === confirm(orderId, paymentId).razorpaySignature,
    createOrder: vi.fn(async ({ amountPaise }) => ({ id: "order_9A", amountPaise, currency: "INR" })),
    ...over,
});
const appWith = (rp) => makeApp({ db: ctx.db, razorpay: rp });
const makeBook = async (over = {}) => {
    const { insertedId } = await ctx.db.collection("books").insertOne({
        title: "A Book",
        authors: ["An Author"],
        category: "Fiction",
        coverUrl: "https://x.org/c.jpg",
        pricePaise: 30000,
        stock: 10,
        isActive: true,
        ...over,
    });
    return insertedId.toString();
};
const putInCart = (app, bookId, qty = 1) => request(app).post("/cart/items").set(alice).send({ bookId, qty });

beforeAll(async () => {
    ctx = await startTestDb();
}, 120000);
afterAll(async () => {
    if (ctx) await ctx.stop();
});
beforeEach(async () => {
    for (const name of ["carts", "books", "orders"]) await ctx.db.collection(name).deleteMany({});
});

describe("POST /checkout", () => {
    it("needs a login", async () => {
        const res = await request(appWith(razorpay())).post("/checkout").send(address);
        expect(res.status).toBe(401);
    });

    it("starts a payment for the cart: 201 with what the page needs to open Razorpay", async () => {
        const rp = razorpay();
        const app = appWith(rp);
        const id = await makeBook({ pricePaise: 30000, stock: 10 });
        await putInCart(app, id, 2);

        const res = await request(app).post("/checkout").set(alice).send(address);

        expect(res.status).toBe(201);
        expect(res.body).toMatchObject({ razorpayOrderId: "order_9A", amountPaise: 64900, currency: "INR", keyId: "rzp_test_abc" });
        expect(res.body.orderNumber).toMatch(/^BS-[0-9A-F]{8}$/);
        expect(new Date(res.body.expiresAt).getTime()).toBeGreaterThan(Date.now());
        expect(rp.createOrder).toHaveBeenCalledWith({ amountPaise: 64900, receipt: res.body.orderNumber });
        expect((await ctx.db.collection("books").findOne({}, { projection: { stock: 1 } })).stock).toBe(8);
        const order = await ctx.db.collection("orders").findOne({ orderNumber: res.body.orderNumber });
        expect(order).toMatchObject({ userUid: "u-alice", status: "pending_payment", shippingAddress: address });
    });

    it("ignores any amount or total the browser sends", async () => {
        const rp = razorpay();
        const app = appWith(rp);
        await putInCart(app, await makeBook({ pricePaise: 30000 }), 1);
        const res = await request(app).post("/checkout").set(alice).send({ ...address, amountPaise: 100 });
        expect(res.status).toBe(400);
        expect(rp.createOrder).not.toHaveBeenCalled();
    });

    it("rejects a bad address with field errors, before touching the cart", async () => {
        const app = appWith(razorpay());
        const id = await makeBook();
        await putInCart(app, id, 1);
        const res = await request(app).post("/checkout").set(alice).send({ ...address, phone: "12345", pincode: "0" });
        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe("VALIDATION_ERROR");
        expect(res.body.error.details.map((d) => d.path).sort()).toEqual(["phone", "pincode"]);
        expect(await ctx.db.collection("orders").countDocuments()).toBe(0);
    });

    it("says 400 for an empty cart", async () => {
        const res = await request(appWith(razorpay())).post("/checkout").set(alice).send(address);
        expect(res.status).toBe(400);
        expect(res.body.error.message).toBe("Your cart is empty");
    });

    it("says 409 OUT_OF_STOCK with the lines that are short", async () => {
        const app = appWith(razorpay());
        const id = await makeBook({ stock: 5 });
        await putInCart(app, id, 4);
        await ctx.db.collection("books").updateMany({}, { $set: { stock: 1 } });
        const res = await request(app).post("/checkout").set(alice).send(address);
        expect(res.status).toBe(409);
        expect(res.body.error.code).toBe("OUT_OF_STOCK");
        expect(res.body.error.details.lines).toEqual([{ bookId: id, availableQty: 1 }]);
    });

    it("says 503 when payments are not set up, and sets no stock aside", async () => {
        const app = appWith(razorpay({ configured: false }));
        const id = await makeBook({ stock: 10 });
        await putInCart(app, id, 2);
        const res = await request(app).post("/checkout").set(alice).send(address);
        expect(res.status).toBe(503);
        expect(res.body.error.code).toBe("PAYMENT_ERROR");
        expect((await ctx.db.collection("books").findOne({})).stock).toBe(10);
    });

    it("says 502 when Razorpay fails, and gives the stock back", async () => {
        const app = appWith(razorpay({ createOrder: vi.fn().mockRejectedValue(AppError.payment("down")) }));
        const id = await makeBook({ stock: 10 });
        await putInCart(app, id, 2);
        const res = await request(app).post("/checkout").set(alice).send(address);
        expect(res.status).toBe(502);
        expect((await ctx.db.collection("books").findOne({})).stock).toBe(10);
        expect(await ctx.db.collection("orders").countDocuments()).toBe(0);
    });
});

describe("POST /checkout/verify", () => {
    const pay = (app, body) => request(app).post("/checkout/verify").set(alice).send(body);
    const checkedOut = async (app) => {
        const id = await makeBook({ pricePaise: 30000, stock: 10 });
        await putInCart(app, id, 2);
        await request(app).post("/checkout").set(alice).send(address);
        return id;
    };

    it("needs a login", async () => {
        const res = await request(appWith(razorpay())).post("/checkout/verify").send(confirm());
        expect(res.status).toBe(401);
    });

    it("marks the order paid and empties the cart: 200 with the order", async () => {
        const app = appWith(razorpay());
        await checkedOut(app);

        const res = await pay(app, confirm());

        expect(res.status).toBe(200);
        expect(res.body.order).toMatchObject({ status: "paid", totals: { totalPaise: 64900 }, shippingAddress: address });
        expect(res.body.order.orderNumber).toMatch(/^BS-[0-9A-F]{8}$/);
        expect(res.body.order).not.toHaveProperty("payment");
        const cart = await request(app).get("/cart").set(alice);
        expect(cart.body.items).toEqual([]);
        expect((await ctx.db.collection("orders").findOne({})).status).toBe("paid");
    });

    it("says 400 when the signature does not match, and leaves the order pending", async () => {
        const app = appWith(razorpay());
        await checkedOut(app);
        const res = await pay(app, confirm("order_9A", "pay_7Z", "wrong key"));
        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe("PAYMENT_ERROR");
        expect((await ctx.db.collection("orders").findOne({})).status).toBe("pending_payment");
    });

    it("rejects a malformed body with field errors", async () => {
        const res = await pay(appWith(razorpay()), { razorpayOrderId: "order_9A" });
        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe("VALIDATION_ERROR");
    });

    it("says 404 for an order the user does not have", async () => {
        const res = await pay(appWith(razorpay()), confirm("order_unknown"));
        expect(res.status).toBe(404);
    });

    it("says 503 when payments are not set up", async () => {
        const res = await pay(appWith(razorpay({ configured: false })), confirm());
        expect(res.status).toBe(503);
    });
});