import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import { startTestDb, makeApp, bearer } from "./helpers.js";

let ctx;
let app;
const alice = bearer("alice");
const admin = bearer("admin");

const makeBook = async (over = {}) => {
    const doc = {
        title: "A Book",
        authors: ["An Author"],
        category: "Fiction",
        coverUrl: "https://x.org/c.jpg",
        pricePaise: 30000,
        stock: 20,
        isActive: true,
        ...over,
    };
    const { insertedId } = await ctx.db.collection("books").insertOne(doc);
    return insertedId.toString();
};

beforeAll(async () => {
    ctx = await startTestDb();
    app = makeApp({ db: ctx.db });
}, 120000);
afterAll(async () => {
    if (ctx) await ctx.stop();
});
beforeEach(async () => {
    await ctx.db.collection("carts").deleteMany({});
    await ctx.db.collection("books").deleteMany({});
});

describe("cart routes: access", () => {
    const routes = [
        ["get", "/cart"],
        ["post", "/cart/items"],
        ["put", "/cart/items/aaaaaaaaaaaaaaaaaaaaaaaa"],
        ["delete", "/cart/items/aaaaaaaaaaaaaaaaaaaaaaaa"],
        ["delete", "/cart"],
    ];

    it.each(routes)("%s %s returns 401 without a token", async (method, path) => {
        const res = await request(app)[method](path);
        expect(res.status).toBe(401);
        expect(res.body.error.code).toBe("UNAUTHORIZED");
    });

    it("returns 401 for a token that is not valid", async () => {
        expect((await request(app).get("/cart").set(bearer("nobody"))).status).toBe(401);
    });
});

describe("GET /cart", () => {
    it("is empty for a new user", async () => {
        const res = await request(app).get("/cart").set(alice);
        expect(res.status).toBe(200);
        expect(res.body.items).toEqual([]);
        expect(res.body.totals.totalPaise).toBe(0);
    });
});

describe("POST /cart/items", () => {
    it("adds a book and answers with the whole cart and its totals", async () => {
        const id = await makeBook({ pricePaise: 30000 });
        const res = await request(app).post("/cart/items").set(alice).send({ bookId: id, qty: 2 });

        expect(res.status).toBe(200);
        expect(res.body.items).toHaveLength(1);
        expect(res.body.items[0]).toMatchObject({ bookId: id, qty: 2, lineTotalPaise: 60000, unavailable: false });
        expect(res.body.items[0].book).toMatchObject({ title: "A Book", pricePaise: 30000 });
        expect(res.body.totals).toMatchObject({ itemCount: 2, subtotalPaise: 60000, shippingPaise: 4900, totalPaise: 64900, freeShippingRemainingPaise: 39900 });
    });

    it("adds one copy when no quantity is sent", async () => {
        const id = await makeBook();
        const res = await request(app).post("/cart/items").set(alice).send({ bookId: id });
        expect(res.body.items[0].qty).toBe(1);
    });

    it("lets the cart persist between requests", async () => {
        const id = await makeBook();
        await request(app).post("/cart/items").set(alice).send({ bookId: id, qty: 3 });
        const res = await request(app).get("/cart").set(alice);
        expect(res.body.items[0].qty).toBe(3);
    });

    it("gives each user their own cart", async () => {
        const id = await makeBook();
        await request(app).post("/cart/items").set(alice).send({ bookId: id, qty: 3 });
        const other = await request(app).get("/cart").set(admin);
        expect(other.body.items).toEqual([]);
    });

    it("rejects a bad body with 400 and details", async () => {
        const id = await makeBook();
        for (const body of [{}, { bookId: "nope" }, { bookId: id, qty: 0 }, { bookId: id, qty: 11 }, { bookId: id, qty: "2" }, { bookId: { $ne: null } }]) {
            const res = await request(app).post("/cart/items").set(alice).send(body);
            expect(res.status).toBe(400);
            expect(res.body.error.code).toBe("VALIDATION_ERROR");
        }
    });

    it("will not take a price from the browser", async () => {
        const id = await makeBook();
        const res = await request(app).post("/cart/items").set(alice).send({ bookId: id, qty: 1, pricePaise: 1 });
        expect(res.status).toBe(400);
    });

    it("answers 404 for a book that does not exist or is archived", async () => {
        const archived = await makeBook({ isActive: false });
        expect((await request(app).post("/cart/items").set(alice).send({ bookId: "aaaaaaaaaaaaaaaaaaaaaaaa" })).status).toBe(404);
        expect((await request(app).post("/cart/items").set(alice).send({ bookId: archived })).status).toBe(404);
    });

    it("answers 409 OUT_OF_STOCK for a sold-out book", async () => {
        const id = await makeBook({ stock: 0 });
        const res = await request(app).post("/cart/items").set(alice).send({ bookId: id });
        expect(res.status).toBe(409);
        expect(res.body.error.code).toBe("OUT_OF_STOCK");
    });
});

describe("PUT /cart/items/:bookId", () => {
    it("sets the quantity", async () => {
        const id = await makeBook();
        await request(app).post("/cart/items").set(alice).send({ bookId: id, qty: 5 });
        const res = await request(app).put(`/cart/items/${id}`).set(alice).send({ qty: 2 });
        expect(res.status).toBe(200);
        expect(res.body.items[0].qty).toBe(2);
    });

    it("answers 404 for a book not in the cart", async () => {
        const id = await makeBook();
        expect((await request(app).put(`/cart/items/${id}`).set(alice).send({ qty: 1 })).status).toBe(404);
    });

    it("answers 409 with the available count when the shelf holds fewer", async () => {
        const id = await makeBook({ stock: 3 });
        await request(app).post("/cart/items").set(alice).send({ bookId: id });
        const res = await request(app).put(`/cart/items/${id}`).set(alice).send({ qty: 5 });
        expect(res.status).toBe(409);
        expect(res.body.error.details).toEqual({ available: 3 });
    });

    it("rejects a bad id or quantity with 400", async () => {
        const id = await makeBook();
        expect((await request(app).put("/cart/items/nope").set(alice).send({ qty: 1 })).status).toBe(400);
        expect((await request(app).put(`/cart/items/${id}`).set(alice).send({ qty: 0 })).status).toBe(400);
        expect((await request(app).put(`/cart/items/${id}`).set(alice).send({})).status).toBe(400);
    });
});

describe("DELETE /cart/items/:bookId and DELETE /cart", () => {
    it("removes a line, and is fine to repeat", async () => {
        const a = await makeBook({ title: "A" });
        const b = await makeBook({ title: "B" });
        await request(app).post("/cart/items").set(alice).send({ bookId: a });
        await request(app).post("/cart/items").set(alice).send({ bookId: b });

        const first = await request(app).delete(`/cart/items/${a}`).set(alice);
        expect(first.status).toBe(200);
        expect(first.body.items.map((item) => item.book.title)).toEqual(["B"]);
        expect((await request(app).delete(`/cart/items/${a}`).set(alice)).status).toBe(200);
    });

    it("rejects a malformed id with 400", async () => {
        expect((await request(app).delete("/cart/items/nope").set(alice)).status).toBe(400);
    });

    it("empties the cart", async () => {
        const id = await makeBook();
        await request(app).post("/cart/items").set(alice).send({ bookId: id, qty: 2 });
        const res = await request(app).delete("/cart").set(alice);
        expect(res.status).toBe(200);
        expect(res.body.items).toEqual([]);
        expect(res.body.totals.totalPaise).toBe(0);
    });
});