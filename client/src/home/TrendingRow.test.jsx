// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import TrendingRow from "./TrendingRow";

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
    pricePaise: 44900,
    stock: 10,
});
const books = (count) => ({ data: { books: Array.from({ length: count }, (_, i) => book(i + 1)) }, error: null });
const show = () =>
    render(
        <MemoryRouter>
            <TrendingRow />
        </MemoryRouter>,
    );

beforeEach(() => {
    fetched.calls = [];
    fetched.result = books(10);
});
afterEach(cleanup);

describe("TrendingRow", () => {
    it("asks for ten featured books", () => {
        show();
        expect(fetched.calls[0]).toEqual({ path: "/books/featured", query: { limit: 10 } });
    });

    it("is a dark Chapter 1 section with the right heading", () => {
        const { container } = show();
        expect(screen.getByRole("region", { name: "Trending now" })).toBeTruthy();
        expect(container.querySelector("section").id).toBe("trending");
        expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Trending now");
        expect(screen.getByText("Chapter 1")).toBeTruthy();
        expect(screen.getByText("top 10").className).toContain("circled");
    });

    it("lists the books in order, each with its rank, title link, author and price", () => {
        show();
        const items = within(screen.getByRole("list", { name: /Top 10 trending/ })).getAllByRole("listitem");
        expect(items).toHaveLength(10);
        expect(items[0].querySelector("[aria-hidden=true]").textContent).toBe("1");
        expect(items[9].querySelector("[aria-hidden=true]").textContent).toBe("10");
        expect(within(items[2]).getByRole("link", { name: "Book 3" }).getAttribute("href")).toBe("/book/65a1b2c3d4e5f60718293a03");
        expect(within(items[2]).getAllByText("An Author")).toHaveLength(2); // under the cover, and printed on a generated cover
        expect(within(items[2]).getAllByText("₹449")).toHaveLength(2); // the sticker, and the copy for screen readers
    });

    it("does not make a screen reader hear a book twice", () => {
        show();
        expect(screen.getAllByRole("link")).toHaveLength(10);
    });

    it("alternates the washi tape", () => {
        const { container } = show();
        const tapes = [...container.querySelectorAll(".washi")].map((tape) => tape.className);
        expect(tapes[0]).toBe("washi washi-3");
        expect(tapes[1]).toBe("washi rotate-[5deg]");
        expect(tapes[2]).toBe("washi washi-3");
    });

    it("is reachable by keyboard, so it can be scrolled with the arrow keys", () => {
        show();
        expect(screen.getByRole("list", { name: /Top 10 trending/ }).getAttribute("tabindex")).toBe("0");
    });

    it("scrolls the row 80% of its width with the arrows", () => {
        vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(1000);
        const scrollBy = vi.fn();
        window.HTMLElement.prototype.scrollBy = scrollBy;
        show();
        fireEvent.click(screen.getByRole("button", { name: "Scroll trending right" }));
        fireEvent.click(screen.getByRole("button", { name: "Scroll trending left" }));
        expect(scrollBy.mock.calls.map(([options]) => options.left)).toEqual([800, -800]);
        vi.restoreAllMocks();
    });

    it("shows grey placeholders while loading", () => {
        fetched.result = { data: null, error: null };
        const { container } = show();
        expect(container.querySelectorAll("[aria-hidden=true].animate-pulse, [aria-hidden=true][class*=animate-pulse]")).toHaveLength(5);
    });

    it("leaves the whole section out when there are no books or the shop is unreachable", () => {
        fetched.result = { data: { books: [] }, error: null };
        expect(show().container.firstChild).toBeNull();
        cleanup();
        fetched.result = { data: null, error: new Error("down") };
        expect(show().container.firstChild).toBeNull();
    });
});