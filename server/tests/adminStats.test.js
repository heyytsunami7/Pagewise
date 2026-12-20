import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import { createRequire } from "node:module";
import { startTestDb, makeApp, bearer } from "./helpers.js";

const require = createRequire(import.meta.url);
const { getStats } = require("../src/services/adminStats");

let ctx;
let app;
const NOW = new Date("2026-12-19T10:00:00.000Z");

const order = (over = {}) => ({
    orderNumber: "BS-00000000",
    userUid: "u-alice",
    status: "paid",
    items: [{ bookId: "b1", title: "Dune", qty: 1 }],
    totals: { totalPaise: 30000 },
    paidAt: NOW,
    createdAt: NOW,
    ...over,
});
let n = 0;
const insertOrders = (...orders) => ctx.db.collection("orders").insertMany(orders.map((o) => ({ ...order(o), orderNumber: `BS-${String(++n).padStart(8, "0")}` })));

beforeAll(async () => {
    ctx = await startTestDb();
    app = makeApp({ db: ctx.db });
}, 120000);
afterAll(async () => {
    if (ctx) await ctx.stop();
});
beforeEach(async () => {
    await ctx.db.collection("orders").deleteMany({});
    await ctx.db.collection("books").deleteMany({});
});

describe("getStats", () => {
    it("is all zeros, with 30 empty days, when nothing has happened", async () => {
        const stats = await getStats(ctx.db, { now: NOW });
        expect(stats.totals).toEqual({ revenuePaise: 0, orders: 0, toShip: 0, activeBooks: 0, lowStockBooks: 0 });
        expect(stats.topBooks).toEqual([]);
        expect(stats.daily).toHaveLength(30);
        expect(stats.daily[0]).toEqual({ date: "2026-11-20", revenuePaise: 0, orders: 0 });
        expect(stats.daily[29]).toEqual({ date: "2026-12-19", revenuePaise: 0, orders: 0 });
    });

    it("adds up paid orders only, and counts the ones still to ship", async () => {
        await insertOrders(
            { totals: { totalPaise: 30000 } },
            { status: "shipped", totals: { totalPaise: 20000 } },
            { status: "delivered", totals: { totalPaise: 10000 } },
            { status: "pending_payment", totals: { totalPaise: 99999 } },
            { status: "cancelled", totals: { totalPaise: 99999 } },
        );
        const { totals } = await getStats(ctx.db, { now: NOW });
        expect(totals).toMatchObject({ revenuePaise: 60000, orders: 3, toShip: 1 });
    });

    it("puts each order on the day it was paid, and leaves out orders older than the window", async () => {
        await insertOrders(
            { paidAt: new Date("2026-12-19T01:00:00.000Z"), totals: { totalPaise: 10000 } },
            { paidAt: new Date("2026-12-19T23:00:00.000Z"), totals: { totalPaise: 5000 } },
            { paidAt: new Date("2026-12-17T12:00:00.000Z"), totals: { totalPaise: 7000 } },
            { paidAt: new Date("2026-11-19T12:00:00.000Z"), totals: { totalPaise: 90000 } }, // 31 days ago
        );
        const { daily, totals } = await getStats(ctx.db, { now: NOW });
        expect(daily.at(-1)).toEqual({ date: "2026-12-19", revenuePaise: 15000, orders: 2 });
        expect(daily.at(-3)).toEqual({ date: "2026-12-17", revenuePaise: 7000, orders: 1 });
        expect(daily.reduce((sum, day) => sum + day.revenuePaise, 0)).toBe(22000);
        expect(totals.revenuePaise).toBe(112000); // the total still counts every paid order
    });

    it("lists the five best sellers by copies sold", async () => {
        const line = (bookId, qty) => ({ bookId, title: `Book ${bookId}`, qty });
        await insertOrders(
            { items: [line("a", 3), line("b", 1)] },
            { items: [line("a", 2), line("c", 4), line("d", 1), line("e", 1), line("f", 1)] },
            { status: "cancelled", items: [line("z", 50)] },
        );
        const { topBooks } = await getStats(ctx.db, { now: NOW });
        expect(topBooks).toHaveLength(5);
        expect(topBooks.slice(0, 2)).toEqual([
            { bookId: "a", title: "Book a", qty: 5 },
            { bookId: "c", title: "Book c", qty: 4 },
        ]);
        expect(topBooks.map((b) => b.bookId)).not.toContain("z");
    });

    it("counts active books, and the ones running low", async () => {
        await ctx.db.collection("books").insertMany([
            { title: "A", isActive: true, stock: 20 },
            { title: "B", isActive: true, stock: 5 },
            { title: "C", isActive: true, stock: 0 },
            { title: "D", isActive: false, stock: 1 },
        ]);
        const { totals } = await getStats(ctx.db, { now: NOW });
        expect(totals).toMatchObject({ activeBooks: 3, lowStockBooks: 2 });
    });
});

describe("GET /admin/stats", () => {
    it("needs a login, and an admin", async () => {
        expect((await request(app).get("/admin/stats")).status).toBe(401);
        expect((await request(app).get("/admin/stats").set(bearer("alice"))).status).toBe(403);
    });

    it("gives the numbers to an admin", async () => {
        const res = await request(app).get("/admin/stats").set(bearer("admin"));
        expect(res.status).toBe(200);
        expect(Object.keys(res.body).sort()).toEqual(["daily", "topBooks", "totals"]);
        expect(res.body.daily).toHaveLength(30);
    });
});