// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import Shop from "./Shop";

const fetched = vi.hoisted(() => ({ result: {}, calls: [], refetch: null }));
vi.mock("@/hooks/useFetch", () => ({
    useFetch: (path, query) => {
        fetched.calls.push({ path, query });
        return { refetch: fetched.refetch, ...fetched.result };
    },
}));

function Where() {
    const { search } = useLocation();
    return <p data-testid="where">{search}</p>;
}

const book = (n, over = {}) => ({
    _id: `65a1b2c3d4e5f60718293a${String(n).padStart(2, "0")}`,
    title: `Book ${n}`,
    authors: ["An Author"],
    pricePaise: 44900,
    stock: 10,
    ...over,
});
const page = (books, over = {}) => ({ books, total: books.length, page: 1, limit: 12, totalPages: 1, ...over });

const show = (url = "/shop") =>
    render(
        <MemoryRouter initialEntries={[url]}>
            <Shop />
            <Where />
        </MemoryRouter>,
    );
const last = () => fetched.calls[fetched.calls.length - 1];

beforeEach(() => {
    fetched.calls = [];
    fetched.refetch = vi.fn();
    fetched.result = { data: page([book(1), book(2)]), error: null, loading: false };
    // some browsers hand back a value from scrollTo; an effect must not pass it on to React as a cleanup
    window.scrollTo = vi.fn(() => Promise.resolve());
});
afterEach(cleanup);

describe("Shop", () => {
    it("asks the books API for the first page, with nothing filtered", () => {
        show();
        expect(last().path).toBe("/books");
        expect(last().query).toEqual({ page: 1, limit: 12, q: "", category: "", sort: "", inStock: undefined });
    });

    it("turns the address into an API request", () => {
        show("/shop?q=dracula&category=Horror&sort=price_asc&inStock=1&page=2");
        expect(last().query).toEqual({ page: 2, limit: 12, q: "dracula", category: "Horror", sort: "price_asc", inStock: 1 });
    });

    it("shows a card for each book and counts them", () => {
        show();
        expect(screen.getAllByRole("article")).toHaveLength(2);
        expect(screen.getByRole("status").textContent).toBe("2 books");
        cleanup();
        fetched.result = { data: page([book(1)]), error: null, loading: false };
        show();
        expect(screen.getByRole("status").textContent).toBe("1 book");
    });

    it("sets the tab title to the search", () => {
        show("/shop?q=dracula");
        expect(document.title).toBe("Search: dracula | Pagewise");
        cleanup();
        show();
        expect(document.title).toBe("Shop | Pagewise");
    });

    it("names the search in the count and clears it with one click", () => {
        show("/shop?q=dracula&category=Horror");
        expect(screen.getByRole("status").textContent).toContain("2 books for “dracula”");
        fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
        expect(screen.getByTestId("where").textContent).toBe("?category=Horror");
    });

    it("puts a picked category in the address and starts again from page 1", () => {
        show("/shop?page=3");
        fireEvent.click(screen.getByRole("button", { name: "Fantasy" }));
        expect(screen.getByTestId("where").textContent).toBe("?category=Fantasy");
    });

    it("shows the pagination only when there is more than one page, and moves to the page picked", () => {
        show();
        expect(screen.queryByRole("navigation", { name: "Pagination" })).toBeNull();
        cleanup();
        fetched.result = { data: page([book(1)], { total: 30, totalPages: 3 }), error: null, loading: false };
        show("/shop?category=Fantasy");
        fireEvent.click(screen.getByRole("button", { name: "Page 2" }));
        expect(screen.getByTestId("where").textContent).toBe("?category=Fantasy&page=2");
    });

    it("scrolls to the top when the page changes", () => {
        fetched.result = { data: page([book(1)], { total: 30, totalPages: 3 }), error: null, loading: false };
        show();
        window.scrollTo.mockClear();
        fireEvent.click(screen.getByRole("button", { name: "Next page" }));
        expect(window.scrollTo).toHaveBeenCalledWith({ top: 0 });
    });

    it("shows grey placeholders while the first load is going", () => {
        fetched.result = { data: null, error: null, loading: true };
        const { container } = show();
        expect(screen.getByRole("status").textContent).toBe("Loading books…");
        expect(container.querySelectorAll("[aria-hidden=true].aspect-\\[2\\/3\\]")).toHaveLength(12);
    });

    it("keeps the old books, dimmed, while a new page loads", () => {
        fetched.result = { data: page([book(1)]), error: null, loading: true };
        const { container } = show();
        expect(screen.getAllByRole("article")).toHaveLength(1);
        expect(container.querySelector("[aria-busy=true]").className).toContain("opacity-60");
    });

    it("explains an empty result and clears the filters", () => {
        fetched.result = { data: page([], { total: 0, totalPages: 0 }), error: null, loading: false };
        show("/shop?q=zzzz&category=Horror");
        expect(screen.getByText("No books match that")).toBeTruthy();
        fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
        expect(screen.getByTestId("where").textContent).toBe("");
    });

    it("does not offer Clear filters when nothing is filtered", () => {
        fetched.result = { data: page([], { total: 0, totalPages: 0 }), error: null, loading: false };
        show();
        expect(screen.getByText("No books match that")).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
    });

    it("shows the error with Try again when the first load fails", () => {
        fetched.result = { data: null, error: new Error("Cannot reach the server."), loading: false };
        show();
        const alert = screen.getByRole("alert");
        expect(within(alert).getByText("Cannot reach the server.")).toBeTruthy();
        fireEvent.click(within(alert).getByRole("button", { name: "Try again" }));
        expect(fetched.refetch).toHaveBeenCalledTimes(1);
    });

    it("keeps showing the books, with the error above them, when a later load fails", () => {
        fetched.result = { data: page([book(1)]), error: new Error("Cannot reach the server."), loading: false };
        show();
        expect(screen.getByRole("alert")).toBeTruthy();
        expect(screen.getAllByRole("article")).toHaveLength(1);
    });
});