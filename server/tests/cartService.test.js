import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { createRequire } from "node:module";
import { ObjectId } from "mongodb";
import { startTestDb } from "./helpers.js";

const require = createRequire(import.meta.url);
const { getCart, addItem, setItemQty, removeItem, clearCart } = require("../src/services/cart");
const { MAX_QTY_PER_LINE, SHIPPING_FLAT_PAISE } = require("../src/constants");

let ctx;
let db;
const alice = "u-alice";
const bob = "u-bob";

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
    const { insertedId } = await db.collection("books").insertOne(doc);
    return { ...doc, _id: insertedId, id: insertedId.toString() };
};
const fail = async (promise) => {
    try {
        await promise;
    } catch (err) {
        return err;
    }
    throw new Error("Expected the call to throw");
};

beforeAll(async () => {
    ctx = await startTestDb();
    db = ctx.db;
}, 120000);
afterAll(async () => {
    if (ctx) await ctx.stop();
});
beforeEach(async () => {
    await db.collection("carts").deleteMany({});
    await db.collection("books").deleteMany({});
});

describe("getCart", () => {
    it("is empty for a user with no cart, and charges nothing", async () => {
        const cart = await getCart(db, alice);
        expect(cart.items).toEqual([]);
        expect(cart.totals).toEqual({ itemCount: 0, subtotalPaise: 0, shippingPaise: 0, totalPaise: 0, freeShippingRemainingPaise: 0 });
    });

    it("shows the book as it is now, with the line total, so price changes show up", async () => {
        const book = await makeBook({ pricePaise: 30000 });
        await addItem(db, alice, book.id, 2);
        await db.collection("books").updateOne({ _id: book._id }, { $set: { pricePaise: 25000 } });

        const cart = await getCart(db, alice);
        expect(cart.items[0]).toMatchObject({ bookId: book.id, qty: 2, unavailable: false, lineTotalPaise: 50000 });
        expect(cart.items[0].book.title).toBe("A Book");
        expect(cart.items[0].book.pricePaise).toBe(25000);
    });

    it("marks an archived book unavailable and leaves it out of the totals", async () => {
        const keep = await makeBook({ title: "Keep", pricePaise: 20000 });
        const gone = await makeBook({ title: "Gone", pricePaise: 90000 });
        await addItem(db, alice, keep.id, 1);
        await addItem(db, alice, gone.id, 1);
        await db.collection("books").updateOne({ _id: gone._id }, { $set: { isActive: false } });

        const cart = await getCart(db, alice);
        const line = cart.items.find((item) => item.bookId === gone.id);
        expect(line).toMatchObject({ unavailable: true, availableQty: 0, lineTotalPaise: 0 });
        expect(cart.totals.subtotalPaise).toBe(20000);
        expect(cart.totals.itemCount).toBe(1);
    });

    it("keeps a deleted book's line, with no book, as unavailable", async () => {
        const book = await makeBook();
        await addItem(db, alice, book.id, 1);
        await db.collection("books").deleteOne({ _id: book._id });

        const cart = await getCart(db, alice);
        expect(cart.items[0]).toMatchObject({ bookId: book.id, book: null, unavailable: true });
        expect(cart.totals.totalPaise).toBe(0);
    });

    it("marks a book that sold out as unavailable", async () => {
        const book = await makeBook();
        await addItem(db, alice, book.id, 1);
        await db.collection("books").updateOne({ _id: book._id }, { $set: { stock: 0 } });
        expect((await getCart(db, alice)).items[0].unavailable).toBe(true);
    });

    it("charges only what the shelf holds when the quantity is above stock", async () => {
        const book = await makeBook({ pricePaise: 10000, stock: 5 });
        await addItem(db, alice, book.id, 5);
        await db.collection("books").updateOne({ _id: book._id }, { $set: { stock: 2 } });

        const cart = await getCart(db, alice);
        expect(cart.items[0]).toMatchObject({ qty: 5, availableQty: 2, unavailable: false, lineTotalPaise: 20000 });
        expect(cart.totals.subtotalPaise).toBe(20000);
    });

    it("adds shipping below the free-shipping threshold and not above it", async () => {
        const cheap = await makeBook({ pricePaise: 20000 });
        await addItem(db, alice, cheap.id, 1);
        expect((await getCart(db, alice)).totals.shippingPaise).toBe(SHIPPING_FLAT_PAISE);
        await addItem(db, alice, cheap.id, 5);
        expect((await getCart(db, alice)).totals.shippingPaise).toBe(0);
    });

    it("keeps each user's cart separate", async () => {
        const book = await makeBook();
        await addItem(db, alice, book.id, 3);
        expect((await getCart(db, bob)).items).toEqual([]);
    });
});

describe("addItem", () => {
    it("puts a new book in the cart", async () => {
        const book = await makeBook();
        const cart = await addItem(db, alice, book.id, 2);
        expect(cart.items).toHaveLength(1);
        expect(cart.items[0]).toMatchObject({ bookId: book.id, qty: 2 });
        expect(cart.totals.itemCount).toBe(2);
    });

    it("stores only the id and quantity, never a price", async () => {
        const book = await makeBook();
        await addItem(db, alice, book.id, 1);
        const stored = await db.collection("carts").findOne({ userUid: alice });
        expect(Object.keys(stored.items[0]).sort()).toEqual(["bookId", "qty"]);
        expect(stored.items[0].bookId).toBeInstanceOf(ObjectId);
        expect(stored.createdAt).toBeInstanceOf(Date);
    });

    it("adds to the quantity of a book already there, without a second line", async () => {
        const book = await makeBook();
        await addItem(db, alice, book.id, 2);
        const cart = await addItem(db, alice, book.id, 3);
        expect(cart.items).toHaveLength(1);
        expect(cart.items[0].qty).toBe(5);
    });

    it("keeps the order lines were added in", async () => {
        const a = await makeBook({ title: "A" });
        const b = await makeBook({ title: "B" });
        await addItem(db, alice, a.id, 1);
        await addItem(db, alice, b.id, 1);
        await addItem(db, alice, a.id, 1);
        expect((await getCart(db, alice)).items.map((item) => item.book.title)).toEqual(["A", "B"]);
    });

    it("stops at the per-line maximum", async () => {
        const book = await makeBook({ stock: 500 });
        await addItem(db, alice, book.id, MAX_QTY_PER_LINE - 1);
        const cart = await addItem(db, alice, book.id, 5);
        expect(cart.items[0].qty).toBe(MAX_QTY_PER_LINE);
    });

    it("stops at the stock", async () => {
        const book = await makeBook({ stock: 3 });
        const cart = await addItem(db, alice, book.id, 8);
        expect(cart.items[0].qty).toBe(3);
    });

    it("refreshes updatedAt on every change and keeps createdAt", async () => {
        const book = await makeBook();
        await addItem(db, alice, book.id, 1, { now: new Date("2026-11-01T00:00:00Z") });
        await addItem(db, alice, book.id, 1, { now: new Date("2026-11-02T00:00:00Z") });
        const stored = await db.collection("carts").findOne({ userUid: alice });
        expect(stored.createdAt).toEqual(new Date("2026-11-01T00:00:00Z"));
        expect(stored.updatedAt).toEqual(new Date("2026-11-02T00:00:00Z"));
    });

    it("answers 404 for a book that does not exist, is archived, or has a bad id, and adds nothing", async () => {
        const archived = await makeBook({ isActive: false });
        for (const id of [new ObjectId().toString(), archived.id, "not-an-id", "123456789012"]) {
            expect((await fail(addItem(db, alice, id, 1))).statusCode).toBe(404);
        }
        expect(await db.collection("carts").countDocuments()).toBe(0);
    });

    it("answers 409 OUT_OF_STOCK for a sold-out book", async () => {
        const book = await makeBook({ stock: 0 });
        const err = await fail(addItem(db, alice, book.id, 1));
        expect(err.statusCode).toBe(409);
        expect(err.code).toBe("OUT_OF_STOCK");
        expect(err.details).toEqual({ available: 0 });
    });
});

describe("setItemQty", () => {
    it("sets the quantity of a line", async () => {
        const book = await makeBook();
        await addItem(db, alice, book.id, 5);
        const cart = await setItemQty(db, alice, book.id, 2);
        expect(cart.items[0].qty).toBe(2);
        expect(cart.totals.itemCount).toBe(2);
    });

    it("answers 404 for a book that is not in the cart, or a bad id", async () => {
        const book = await makeBook();
        expect((await fail(setItemQty(db, alice, book.id, 1))).statusCode).toBe(404);
        expect((await fail(setItemQty(db, alice, "nope", 1))).statusCode).toBe(404);
    });

    it("answers 404 when the book has been archived since", async () => {
        const book = await makeBook();
        await addItem(db, alice, book.id, 1);
        await db.collection("books").updateOne({ _id: book._id }, { $set: { isActive: false } });
        expect((await fail(setItemQty(db, alice, book.id, 2))).statusCode).toBe(404);
    });

    it("answers 409 with how many are left when asking for more than the stock", async () => {
        const book = await makeBook({ stock: 4 });
        await addItem(db, alice, book.id, 1);
        const err = await fail(setItemQty(db, alice, book.id, 6));
        expect(err.statusCode).toBe(409);
        expect(err.code).toBe("OUT_OF_STOCK");
        expect(err.details).toEqual({ available: 4 });
        expect((await getCart(db, alice)).items[0].qty).toBe(1);
    });
});

describe("removeItem and clearCart", () => {
    it("removes one line and leaves the others", async () => {
        const a = await makeBook({ title: "A" });
        const b = await makeBook({ title: "B" });
        await addItem(db, alice, a.id, 1);
        await addItem(db, alice, b.id, 1);
        const cart = await removeItem(db, alice, a.id);
        expect(cart.items.map((item) => item.book.title)).toEqual(["B"]);
    });

    it("does not mind removing a book that is not there, or has a bad id", async () => {
        const book = await makeBook();
        await addItem(db, alice, book.id, 1);
        expect((await removeItem(db, alice, new ObjectId().toString())).items).toHaveLength(1);
        expect((await removeItem(db, alice, "nope")).items).toHaveLength(1);
        expect((await removeItem(db, bob, book.id)).items).toEqual([]);
    });

    it("removes a line even when its book no longer exists", async () => {
        const book = await makeBook();
        await addItem(db, alice, book.id, 1);
        await db.collection("books").deleteOne({ _id: book._id });
        expect((await removeItem(db, alice, book.id)).items).toEqual([]);
    });

    it("empties the cart, only for that user", async () => {
        const book = await makeBook();
        await addItem(db, alice, book.id, 2);
        await addItem(db, bob, book.id, 1);
        const cart = await clearCart(db, alice);
        expect(cart.items).toEqual([]);
        expect(cart.totals.totalPaise).toBe(0);
        expect((await getCart(db, bob)).items).toHaveLength(1);
    });
});