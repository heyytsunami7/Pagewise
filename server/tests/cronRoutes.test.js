import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import { startTestDb, makeApp } from "./helpers.js";

let ctx;
const SECRET = "s3cret-value";
const ago = (minutes) => new Date(Date.now() - minutes * 60 * 1000);

beforeAll(async () => {
    ctx = await startTestDb();
}, 120000);
afterAll(async () => {
    if (ctx) await ctx.stop();
});
beforeEach(async () => {
    await ctx.db.collection("orders").deleteMany({});
    await ctx.db.collection("books").deleteMany({});
});

describe("GET /cron/release-orders", () => {
    it("refuses everyone when no secret is set", async () => {
        const app = makeApp({ db: ctx.db });
        expect((await request(app).get("/cron/release-orders")).status).toBe(403);
        expect((await request(app).get("/cron/release-orders").set("Authorization", "Bearer ")).status).toBe(403);
    });

    it("refuses a missing or wrong secret", async () => {
        const app = makeApp({ db: ctx.db, cronSecret: SECRET });
        expect((await request(app).get("/cron/release-orders")).status).toBe(401);
        expect((await request(app).get("/cron/release-orders").set("Authorization", "Bearer nope")).status).toBe(401);
    });

    it("cancels the checkouts that ran out of time and gives their books back", async () => {
        const app = makeApp({ db: ctx.db, cronSecret: SECRET });
        const { insertedId } = await ctx.db.collection("books").insertOne({ title: "Dune", stock: 1, isActive: true });
        const order = (orderNumber, over) => ({
            orderNumber,
            userUid: "u-alice",
            status: "pending_payment",
            items: [{ bookId: insertedId, qty: 2 }],
            expiresAt: ago(1),
            createdAt: ago(16),
            ...over,
        });
        await ctx.db.collection("orders").insertMany([order("BS-00000001"), order("BS-00000002", { expiresAt: new Date(Date.now() + 600000) })]);

        const res = await request(app).get("/cron/release-orders").set("Authorization", `Bearer ${SECRET}`);

        expect(res.status).toBe(200);
        expect(res.body).toEqual({ released: 1 });
        expect((await ctx.db.collection("orders").findOne({ orderNumber: "BS-00000001" })).status).toBe("cancelled");
        expect((await ctx.db.collection("orders").findOne({ orderNumber: "BS-00000002" })).status).toBe("pending_payment");
        expect((await ctx.db.collection("books").findOne({ _id: insertedId })).stock).toBe(3);
    });
}); 