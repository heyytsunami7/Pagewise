// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, cleanup, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import NewArrivals from "./NewArrivals";

const fetched = vi.hoisted(() => ({ calls: [], result: {} }));
vi.mock("@/hooks/useFetch", () => ({
    useFetch: (path, query) => {
        fetched.calls.push({ path, query });
        return fetched.result;
    },
}));

const book = (n, over = {}) => ({
    _id: `65a1b2c3d4e5f60718293a${String(n).padStart(2, "0")}`,
    title: `Book ${n}`,
    authors: ["An Author"],
    pricePaise: 29900,
    stock: 10,
    ...over,
});
const show = () =>
    render(
        <MemoryRouter>
            <NewArrivals />
        </MemoryRouter>,
    );

beforeEach(() => {
    fetched.calls = [];
    fetched.result = { data: { books: [book(1), book(2), book(3)] }, error: null };
});
afterEach(cleanup);

describe("NewArrivals", () => {
    it("asks for the eight newest books", () => {
        show();
        expect(fetched.calls[0]).toEqual({ path: "/books/new", query: { limit: 8 } });
    });

    it("is Chapter 3 with its heading and a link to the whole shop", () => {
        const { container } = show();
        expect(container.querySelector("section").id).toBe("new");
        expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("New arrivals");
        expect(screen.getByText("Chapter 3")).toBeTruthy();
        expect(screen.getByRole("link", { name: "See all books" }).getAttribute("href")).toBe("/shop");
    });

    it("shows a card for each book in a row that scrolls sideways, each stamped New", () => {
        const { container } = show();
        const row = screen.getByRole("list", { name: /New arrivals/ });
        expect(row.getAttribute("tabindex")).toBe("0");
        expect(within(row).getAllByRole("article")).toHaveLength(3);
        expect([...container.querySelectorAll(".rstamp")].map((stamp) => stamp.textContent)).toEqual(["New", "New", "New"]);
    });

    it("stamps a sold-out book Sold out instead of New", () => {
        fetched.result = { data: { books: [book(1, { stock: 0 })] }, error: null };
        const { container } = show();
        expect([...container.querySelectorAll(".rstamp")].map((stamp) => stamp.textContent)).toEqual(["Sold out"]);
    });

    it("explains when there is nothing new", () => {
        fetched.result = { data: { books: [] }, error: null };
        show();
        expect(screen.getByText("No new arrivals yet")).toBeTruthy();
        expect(screen.queryByRole("article")).toBeNull();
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