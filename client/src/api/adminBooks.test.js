import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("./client", async () => {
    const actual = await vi.importActual("./client");
    return { ...actual, apiFetch: vi.fn() };
});
import { apiFetch, ApiError } from "./client";
import { getAdminBook, adminBookLoader, createBook, updateBook, deleteBook, restoreBook } from "./adminBooks";

const book = { _id: "65a1b2c3d4e5f60718293a4b", title: "The Hobbit" };
const caught = (promise) => promise.then(() => null, (error) => error);

beforeEach(() => {
    apiFetch.mockReset();
});

describe("getAdminBook", () => {
    it("reads the whole book from the admin route", async () => {
        apiFetch.mockResolvedValue({ book });
        await expect(getAdminBook(book._id)).resolves.toEqual(book);
        expect(apiFetch).toHaveBeenCalledWith(`/admin/books/${book._id}`, { signal: undefined });
    });

    it("makes the id safe to put in a path, and passes the abort signal on", async () => {
        apiFetch.mockResolvedValue({ book });
        const { signal } = new AbortController();
        await getAdminBook("a/b?c", signal);
        expect(apiFetch.mock.calls[0][0]).toBe("/admin/books/a%2Fb%3Fc");
        expect(apiFetch.mock.calls[0][1].signal).toBe(signal);
    });

    it("reports a malformed id (400) as a missing book (404), and lets other errors through", async () => {
        apiFetch.mockImplementation(() => Promise.reject(new ApiError("Must be a valid book id", { status: 400, code: "VALIDATION_ERROR" })));
        const missing = await caught(getAdminBook("nope"));
        expect(missing).toBeInstanceOf(ApiError);
        expect(missing.status).toBe(404);
        const forbidden = new ApiError("Not allowed", { status: 403, code: "FORBIDDEN" });
        apiFetch.mockImplementation(() => Promise.reject(forbidden));
        expect(await caught(getAdminBook(book._id))).toBe(forbidden);
    });
});

describe("adminBookLoader", () => {
    it("loads the book named in the route, and cancels with the navigation", async () => {
        apiFetch.mockResolvedValue({ book });
        const { signal } = new AbortController();
        await expect(adminBookLoader({ params: { id: book._id }, request: { signal } })).resolves.toEqual(book);
        expect(apiFetch.mock.calls[0][1].signal).toBe(signal);
    });
});

describe("createBook", () => {
    it("posts the form data and resolves with the new book", async () => {
        apiFetch.mockResolvedValue({ book });
        const data = { title: "The Hobbit", pricePaise: 44900 };
        await expect(createBook(data)).resolves.toEqual(book);
        expect(apiFetch).toHaveBeenCalledWith("/admin/books", { method: "POST", body: data });
    });

    it("lets the server's validation errors through, with their details", async () => {
        const invalid = new ApiError("Invalid request", { status: 400, code: "VALIDATION_ERROR", details: [{ path: "title", message: "Required" }] });
        apiFetch.mockImplementation(() => Promise.reject(invalid));
        expect(await caught(createBook({}))).toBe(invalid);
    });
});

describe("updateBook", () => {
    it("patches only what it is given, null included, and resolves with the book", async () => {
        apiFetch.mockResolvedValue({ book });
        const changes = { stock: 3, readUrl: null };
        await expect(updateBook(book._id, changes)).resolves.toEqual(book);
        expect(apiFetch).toHaveBeenCalledWith(`/admin/books/${book._id}`, { method: "PATCH", body: changes });
    });
});

describe("deleteBook", () => {
    it("resolves with what happened: archived or deleted", async () => {
        apiFetch.mockResolvedValue({ archived: true, deleted: false });
        await expect(deleteBook(book._id)).resolves.toEqual({ archived: true, deleted: false });
        expect(apiFetch).toHaveBeenCalledWith(`/admin/books/${book._id}`, { method: "DELETE" });
    });
});

describe("restoreBook", () => {
    it("posts to the restore route and resolves with the book", async () => {
        apiFetch.mockResolvedValue({ book: { ...book, isActive: true } });
        await expect(restoreBook(book._id)).resolves.toEqual({ ...book, isActive: true });
        expect(apiFetch).toHaveBeenCalledWith(`/admin/books/${book._id}/restore`, { method: "POST" });
    });
});