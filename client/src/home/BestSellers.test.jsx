// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import BestSellers from "./BestSellers";

const fetched = vi.hoisted(() => ({ calls: [], result: {} }));
vi.mock("@/hooks/useFetch", () => ({
    useFetch: (path, query) => {
        fetched.calls.push({ path, query });
        return fetched.result;
    },
}));

const book = (n) => ({
    _id: `65a1b2c3d4e5f60718293a${String(n).padStart(2, "0")}`,
    title: `Book ${n}`,
    authors: ["An Author"],
    pricePaise: 29900,
    stock: 10,
});
const show = () =>
    render(
        <MemoryRouter>
            <BestSellers />
        </MemoryRouter>,
    );

beforeEach(() => {
    fetched.calls = [];
    fetched.result = { data: { books: [1, 2, 3, 4, 5].map(book) }, error: null };
});
afterEach(cleanup);

describe("BestSellers", () => {
    it("asks for the five best sellers", () => {
        show();
        expect(fetched.calls[0]).toEqual({ path: "/books/best-sellers", query: { limit: 5 } });
    });

    it("is Chapter 4 with its heading and a link to the whole shop", () => {
        const { container } = show();
        expect(container.querySelector("section").id).toBe("best");
        expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Best sellers");
        expect(screen.getByText("Chapter 4")).toBeTruthy();
        expect(screen.getByRole("link", { name: "See all books" }).getAttribute("href")).toBe("/shop");
    });

    it("shows the books in rank order, each with a numbered ribbon", () => {
        show();
        expect(screen.getAllByRole("article")).toHaveLength(5);
        expect(screen.getAllByRole("img").map((ribbon) => ribbon.getAttribute("aria-label"))).toEqual(["Rank 1", "Rank 2", "Rank 3", "Rank 4", "Rank 5"]);
        expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["Book 1", "Book 2", "Book 3", "Book 4", "Book 5"]);
    });

    it("has no New stamp: these are the popular ones, not the newest", () => {
        const { container } = show();
        expect(container.querySelectorAll(".rstamp")).toHaveLength(0);
    });

    it("explains when there is nothing to show", () => {
        fetched.result = { data: { books: [] }, error: null };
        show();
        expect(screen.getByText("No best sellers yet")).toBeTruthy();
    });

    it("shows grey placeholders while loading, and leaves the section out if the shop is down", () => {
        fetched.result = { data: null, error: null };
        const { container } = show();
        expect(container.querySelectorAll("[aria-hidden=true].aspect-\\[2\\/3\\]")).toHaveLength(5);
        cleanup();
        fetched.result = { data: null, error: new Error("down") };
        expect(show().container.firstChild).toBeNull();
    });
});