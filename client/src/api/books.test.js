import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("./client", async () => {
    const actual = await vi.importActual("./client");
    return { ...actual, apiFetch: vi.fn() };
});
import { apiFetch, ApiError } from "./client";
import { fetchBook, bookLoader } from "./books";

const book = { _id: "65a1b2c3d4e5f60718293a4b", title: "The Hobbit" };

// the error a promise rejects with, as a plain value to inspect
const caught = (promise) => promise.then(() => null, (error) => error);

beforeEach(() => {
    apiFetch.mockReset();
});

describe("fetchBook", () => {
    it("asks the public books route and returns the book", async () => {
        apiFetch.mockResolvedValue({ book });
        await expect(fetchBook(book._id)).resolves.toEqual(book);
        expect(apiFetch).toHaveBeenCalledWith(`/books/${book._id}`, { signal: undefined });
    });

    it("makes the id safe to put in a path", async () => {
        apiFetch.mockResolvedValue({ book });
        await fetchBook("a/b?c");
        expect(apiFetch.mock.calls[0][0]).toBe("/books/a%2Fb%3Fc");
    });

    it("passes the abort signal on", async () => {
        apiFetch.mockResolvedValue({ book });
        const { signal } = new AbortController();
        await fetchBook(book._id, signal);
        expect(apiFetch.mock.calls[0][1].signal).toBe(signal);
    });

    it("reports a malformed id (400) as a missing book (404)", async () => {
        apiFetch.mockImplementation(() => Promise.reject(new ApiError("Must be a valid book id", { status: 400, code: "VALIDATION_ERROR" })));
        const error = await caught(fetchBook("nope"));
        expect(error).toBeInstanceOf(ApiError);
        expect(error.status).toBe(404);
        expect(error.message).toBe("Book not found");
    });

    it("lets every other error through unchanged", async () => {
        const missing = new ApiError("Book not found", { status: 404, code: "NOT_FOUND" });
        apiFetch.mockImplementation(() => Promise.reject(missing));
        expect(await caught(fetchBook(book._id))).toBe(missing);
        const down = new ApiError("Cannot reach the server.");
        apiFetch.mockImplementation(() => Promise.reject(down));
        expect(await caught(fetchBook(book._id))).toBe(down);
    });
});

describe("bookLoader", () => {
    it("loads the book named in the route, and cancels with the navigation", async () => {
        apiFetch.mockResolvedValue({ book });
        const { signal } = new AbortController();
        await expect(bookLoader({ params: { id: book._id }, request: { signal } })).resolves.toEqual(book);
        expect(apiFetch.mock.calls[0][1].signal).toBe(signal);
    });
});