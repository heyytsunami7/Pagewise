import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { startTestDb, makeApp } from "./helpers.js";

let ctx;
let app;
let id; // book title -> id (hex string)

const day = (n) => new Date(Date.UTC(2026, 0, n));
const book = (title, extra = {}) => ({
    title,
    authors: ["An Author"],
    category: "Fiction",
    description: `About ${title}.`,
    coverUrl: "https://covers.openlibrary.org/b/id/1-L.jpg",
    pricePaise: 29900,
    stock: 5,
    subjects: [],
    isActive: true,
    isFeatured: false,
    source: { provider: "manual" },
    createdAt: day(1),
    updatedAt: day(1),
    ...extra,
});

const SHELF = [
    book("Alpha", { isFeatured: true, createdAt: day(1) }),
    book("Bravo", { category: "Mystery", createdAt: day(2) }),
    book("Charlie", { category: "Mystery", isFeatured: true, createdAt: day(3) }),
    book("Delta", { category: "History", createdAt: day(4), readUrl: "https://www.gutenberg.org/ebooks/1.html.images" }),
    book("Echo", { isFeatured: true, createdAt: day(5) }),
    book("Archived", { isFeatured: true, isActive: false, createdAt: day(6) }),
];

const titles = (res) => res.body.books.map((b) => b.title);

beforeAll(async () => {
    ctx = await startTestDb();
    app = makeApp({ db: ctx.db });
    const inserted = await ctx.db.collection("books").insertMany(SHELF);
    id = Object.fromEntries(SHELF.map((b, i) => [b.title, inserted.insertedIds[i]]));
    // Bravo sold 3, Alpha sold 1. A pending order does not count.
    const order = (status, items) => ({ orderNumber: `BS-${status}-${items.length}`, status, items });
    await ctx.db.collection("orders").insertMany([
        order("delivered", [{ bookId: id.Bravo, qty: 3 }]),
        order("paid", [{ bookId: id.Alpha, qty: 1 }]),
        order("pending", [{ bookId: id.Echo, qty: 50 }]),
    ]);
}, 120000);

afterAll(async () => {
    if (ctx) await ctx.stop();
});

describe("GET /books/featured", () => {
    it("lists the hand-picked active books, without needing a login", async () => {
        const res = await request(app).get("/books/featured");
        expect(res.status).toBe(200);
        expect(titles(res)).toEqual(["Alpha", "Charlie", "Echo"]);
    });

    it("is not mistaken for a book id by GET /books/:id", async () => {
        const res = await request(app).get("/books/featured");
        expect(res.body.error).toBeUndefined();
    });

    it("returns card fields only, never long text or internal fields", async () => {
        const [first] = (await request(app).get("/books/featured")).body.books;
        expect(typeof first._id).toBe("string");
        expect(first).toMatchObject({ title: "Alpha", pricePaise: 29900, stock: 5, isFeatured: true });
        for (const hidden of ["description", "isActive", "source", "createdAt", "updatedAt"]) {
            expect(first[hidden], hidden).toBeUndefined();
        }
    });

    it("honours limit", async () => {
        const res = await request(app).get("/books/featured?limit=2");
        expect(titles(res)).toEqual(["Alpha", "Charlie"]);
    });
});

describe("GET /books/new", () => {
    it("lists the newest active books first, skipping archived ones", async () => {
        const res = await request(app).get("/books/new");
        expect(res.status).toBe(200);
        expect(titles(res)).toEqual(["Echo", "Delta", "Charlie", "Bravo", "Alpha"]);
    });

    it("honours limit", async () => {
        expect(titles(await request(app).get("/books/new?limit=2"))).toEqual(["Echo", "Delta"]);
    });
});

describe("GET /books/best-sellers", () => {
    it("ranks books by copies sold, ignoring unpaid orders, then tops up with featured and newest", async () => {
        const res = await request(app).get("/books/best-sellers?limit=4");
        expect(res.status).toBe(200);
        // Bravo (3 sold) and Alpha (1 sold) first; Echo's 50 copies were in a pending order, so it
        // only appears through the top-up, which prefers featured books and then the newest.
        expect(titles(res)).toEqual(["Bravo", "Alpha", "Echo", "Charlie"]);
    });
});

describe("limit validation on the home book lists", () => {
    it.each(["/books/featured", "/books/new", "/books/best-sellers"])("%s rejects a bad limit with 400", async (path) => {
        for (const query of ["limit=0", "limit=25", "limit=abc", "limit=2.5", "limit[$gt]=1", "page=2"]) {
            const res = await request(app).get(`${path}?${query}`);
            expect(res.status, `${path}?${query}`).toBe(400);
            expect(res.body.error.code).toBe("VALIDATION_ERROR");
        }
    });

    it("treats an empty limit as no limit", async () => {
        expect((await request(app).get("/books/new?limit=")).status).toBe(200);
    });
});

describe("GET /categories", () => {
    it("lists all ten categories in order, each with its number of active books", async () => {
        const res = await request(app).get("/categories");
        expect(res.status).toBe(200);
        expect(res.body.categories).toHaveLength(10);
        const count = Object.fromEntries(res.body.categories.map((c) => [c.category, c.count]));
        expect(count).toMatchObject({ Fiction: 2, Mystery: 2, History: 1, Horror: 0, Business: 0 });
        expect(res.body.categories[0].category).toBe("Fiction");
    });
});

describe("GET /stats", () => {
    it("gives real counts of active books, categories in use and free-to-read books", async () => {
        const res = await request(app).get("/stats");
        expect(res.status).toBe(200);
        // Archived is left out of all three
        expect(res.body).toEqual({ books: 5, categories: 3, freeToRead: 1 });
    });
});