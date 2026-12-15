// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, within, act, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
vi.mock("@/api/adminBooks", () => ({ deleteBook: vi.fn(), restoreBook: vi.fn() }));
import { deleteBook } from "@/api/adminBooks";
import AdminBooks from "./AdminBooks";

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
    authors: ["An Author", "Co Author"],
    category: "Fantasy",
    pricePaise: 44900,
    stock: 10,
    isActive: true,
    ...over,
});
const page = (books, over = {}) => ({ books, total: books.length, page: 1, limit: 20, totalPages: 1, ...over });

const show = (url = "/admin/books") =>
    render(
        <MemoryRouter initialEntries={[url]}>
            <AdminBooks />
            <Where />
        </MemoryRouter>,
    );
const last = () => fetched.calls[fetched.calls.length - 1];
const where = () => screen.getByTestId("where").textContent;

beforeEach(() => {
    fetched.calls = [];
    fetched.refetch = vi.fn();
    fetched.result = { data: page([book(1), book(2, { stock: 0, isActive: false })]), error: null, loading: false };
});
afterEach(() => {
    vi.useRealTimers();
    cleanup();
});

describe("AdminBooks", () => {
    it("asks the admin API for the first page of active books, newest first", () => {
        show();
        expect(last()).toEqual({
            path: "/admin/books",
            query: { page: 1, limit: 20, q: "", status: "active", category: "", sort: "newest" },
        });
    });

    it("asks for what the address says", () => {
        show("/admin/books?q=dune&status=archived&category=Horror&sort=stock_asc&page=2");
        expect(last().query).toEqual({ page: 2, limit: 20, q: "dune", status: "archived", category: "Horror", sort: "stock_asc" });
        expect(screen.getByRole("searchbox", { name: "Search books" }).value).toBe("dune");
    });

    it("shows one row per book with title, authors, category, price, stock and status", () => {
        show();
        const rows = screen.getAllByRole("row").slice(1);
        expect(rows).toHaveLength(2);
        const first = within(rows[0]);
        // a book with no cover gets a drawn one that repeats the title, so look for the title in the table text
        expect(rows[0].querySelector("p.font-display").textContent).toBe("Book 1");
        expect(first.getAllByText("An Author, Co Author").length).toBeGreaterThan(0);
        expect(first.getByText("Fantasy")).toBeTruthy();
        expect(first.getByText("₹449")).toBeTruthy();
        expect(first.getByText("In stock")).toBeTruthy();
        expect(first.getByText("Active")).toBeTruthy();
        const second = within(rows[1]);
        expect(second.getByText("Sold out")).toBeTruthy();
        expect(second.getByText("Archived")).toBeTruthy();
    });
    it("has Delete for an active book and Restore for an archived one", () => {
        show();
        const rows = screen.getAllByRole("row").slice(1);
        expect(within(rows[0]).getByRole("button", { name: "Delete Book 1" })).toBeTruthy();
        expect(within(rows[1]).getByRole("button", { name: "Restore Book 2" })).toBeTruthy();
    });

    it("reloads the list after a delete", async () => {
        deleteBook.mockResolvedValue({ archived: false, deleted: true });
        show();
        fireEvent.click(screen.getByRole("button", { name: "Delete Book 1" }));
        fireEvent.click(screen.getByRole("button", { name: "Yes, delete" }));
        await waitFor(() => expect(fetched.refetch).toHaveBeenCalledTimes(1));
    });

    it("steps back a page when the last book on a page is deleted", async () => {
        deleteBook.mockResolvedValue({ archived: false, deleted: true });
        fetched.result = { data: page([book(1)], { total: 21, page: 2, totalPages: 2 }), error: null, loading: false };
        show("/admin/books?page=2");
        fireEvent.click(screen.getByRole("button", { name: "Delete Book 1" }));
        fireEvent.click(screen.getByRole("button", { name: "Yes, delete" }));
        await waitFor(() => expect(where()).toBe(""));
        expect(fetched.refetch).not.toHaveBeenCalled();
    });
    it("links to the Add a book form", () => {
        show();
        expect(screen.getByRole("link", { name: /Add a book/ }).getAttribute("href")).toBe("/admin/books/new");
    });
    it("has an Edit link to each book's form", () => {
        show();
        const rows = screen.getAllByRole("row").slice(1);
        expect(within(rows[0]).getByRole("link", { name: "Edit Book 1" }).getAttribute("href")).toBe("/admin/books/65a1b2c3d4e5f60718293a01/edit");
    });
    it("counts the books", () => {
        show();
        expect(screen.getByRole("status").textContent).toBe("2 books");
        cleanup();
        fetched.result = { data: page([book(1)]), error: null, loading: false };
        show();
        expect(screen.getByRole("status").textContent).toBe("1 book");
    });

    it("puts a status in the address, and marks the one in use", () => {
        show();
        expect(screen.getByRole("button", { name: "Active" }).getAttribute("aria-pressed")).toBe("true");
        fireEvent.click(screen.getByRole("button", { name: "Archived" }));
        expect(where()).toBe("?status=archived");
        expect(screen.getByRole("button", { name: "Archived" }).getAttribute("aria-pressed")).toBe("true");
    });

    it("puts a category and a sort in the address, and goes back to page 1", () => {
        show("/admin/books?page=3");
        fireEvent.change(screen.getByLabelText("Category"), { target: { value: "Horror" } });
        expect(where()).toBe("?category=Horror");
        fireEvent.change(screen.getByLabelText("Sort"), { target: { value: "stock_asc" } });
        expect(where()).toBe("?category=Horror&sort=stock_asc");
    });

    it("searches 300 ms after the last key, not on every key", () => {
        vi.useFakeTimers();
        show();
        const box = screen.getByRole("searchbox", { name: "Search books" });
        fireEvent.change(box, { target: { value: "d" } });
        fireEvent.change(box, { target: { value: "du" } });
        act(() => vi.advanceTimersByTime(250));
        expect(where()).toBe("");
        act(() => vi.advanceTimersByTime(100));
        expect(where()).toBe("?q=du");
        expect(box.value).toBe("du");
    });

    it("keeps what is typed while the address catches up", () => {
        vi.useFakeTimers();
        show();
        const box = screen.getByRole("searchbox", { name: "Search books" });
        fireEvent.change(box, { target: { value: "du" } });
        act(() => vi.advanceTimersByTime(300));
        fireEvent.change(box, { target: { value: "dun" } });
        expect(box.value).toBe("dun");
        act(() => vi.advanceTimersByTime(300));
        expect(where()).toBe("?q=dun");
    });

    it("clears every filter, and the search box with them", () => {
        show("/admin/books?q=dune&status=all");
        fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
        expect(where()).toBe("");
        expect(screen.getByRole("searchbox", { name: "Search books" }).value).toBe("");
    });

    it("offers no Clear filters when nothing is filtered", () => {
        show();
        expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
    });

    it("pages through the list", () => {
        fetched.result = { data: page([book(1)], { total: 45, page: 1, totalPages: 3 }), error: null, loading: false };
        show();
        fireEvent.click(screen.getByRole("button", { name: "Page 2" }));
        expect(where()).toBe("?page=2");
    });

    it("shows placeholders while loading for the first time", () => {
        fetched.result = { data: null, error: null, loading: true };
        show();
        expect(screen.getByRole("status").textContent).toBe("Loading books…");
        expect(screen.queryByRole("table")).toBeNull();
    });

    it("says when nothing matches", () => {
        fetched.result = { data: page([]), error: null, loading: false };
        show("/admin/books?q=zzz");
        expect(screen.getByText("No books match that")).toBeTruthy();
        expect(screen.queryByRole("table")).toBeNull();
    });

    it("shows a failed load with a way to try again", () => {
        fetched.result = { data: null, error: new Error("No connection"), loading: false };
        show();
        expect(screen.getByRole("alert").textContent).toContain("No connection");
        fireEvent.click(screen.getByRole("button", { name: "Try again" }));
        expect(fetched.refetch).toHaveBeenCalledTimes(1);
    });

    it("keeps the table when a later load fails, and says so", () => {
        fetched.result = { data: page([book(1)]), error: new Error("Lost it"), loading: false };
        show();
        expect(screen.getByRole("table")).toBeTruthy();
        expect(screen.getByRole("alert").textContent).toContain("Lost it");
    });

    it("sets the tab title", () => {
        show();
        expect(document.title).toBe("Books | Pagewise");
    });
});