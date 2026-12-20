// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AdminHome from "./AdminHome";

const auth = vi.hoisted(() => ({ user: null }));
vi.mock("@/store/authStore", () => ({ useAuthStore: (select) => select(auth) }));
const fetched = vi.hoisted(() => ({ result: {}, calls: [], refetch: null }));
vi.mock("@/hooks/useFetch", () => ({
    useFetch: (path, query) => {
        fetched.calls.push({ path, query });
        return { refetch: fetched.refetch, ...fetched.result };
    },
}));

const stats = (over = {}) => ({
    totals: { revenuePaise: 1250000, orders: 12, toShip: 3, activeBooks: 40, lowStockBooks: 4 },
    daily: [
        { date: "2026-12-18", revenuePaise: 0, orders: 0 },
        { date: "2026-12-19", revenuePaise: 30000, orders: 1 },
    ],
    topBooks: [
        { bookId: "a", title: "Dune", qty: 5 },
        { bookId: "b", title: "Emma", qty: 2 },
    ],
    ...over,
});

beforeEach(() => {
    fetched.calls = [];
    fetched.refetch = vi.fn();
    fetched.result = { data: stats(), error: null, loading: false };
    auth.user = { displayName: "Saksham", email: "boss@example.com" };
});
afterEach(cleanup);

const show = (user) => {
    if (user) auth.user = user;
    return render(
        <MemoryRouter>
            <AdminHome />
        </MemoryRouter>,
    );
};
const numbers = () => screen.getByRole("region", { name: "The shop in numbers" });

describe("AdminHome", () => {
    it("welcomes the admin by name, or by email when there is no name", () => {
        show();
        expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Welcome, Saksham");
        cleanup();
        show({ email: "boss@example.com" });
        expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Welcome, boss@example.com");
    });

    it("asks for the shop's numbers", () => {
        show();
        expect(fetched.calls[0].path).toBe("/admin/stats");
    });

    it("shows revenue, orders, orders to ship and books running low", () => {
        show();
        const view = within(numbers());
        expect(view.getByText("Revenue").nextSibling.textContent).toBe("₹12,500");
        expect(view.getByText("Orders").nextSibling.textContent).toBe("12");
        expect(view.getByText("To ship").nextSibling.textContent).toBe("3");
        expect(view.getByText("Running low").nextSibling.textContent).toBe("4");
    });

    it("links the numbers to the page that deals with them", () => {
        show();
        const href = (name) => screen.getByRole("link", { name: new RegExp(name) }).getAttribute("href");
        expect(href("^To ship")).toBe("/admin/orders?status=paid");
        expect(href("^Running low")).toBe("/admin/books?sort=stock_asc");
    });

    it("draws the revenue chart and lists the best sellers", () => {
        show();
        expect(screen.getByRole("img", { name: /Revenue per day/ })).toBeTruthy();
        expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Dune×5", "Emma×2"]);
    });

    it("says so when nothing has sold", () => {
        fetched.result = { data: stats({ topBooks: [] }), error: null, loading: false };
        show();
        expect(screen.getByText("Nothing sold yet.")).toBeTruthy();
    });

    it("shows grey blocks while loading, and an error with a retry if it fails", () => {
        fetched.result = { data: null, error: null, loading: true };
        const { container } = show();
        expect(container.querySelectorAll("[aria-hidden='true']").length).toBeGreaterThan(0);
        cleanup();
        fetched.result = { data: null, error: new Error("Cannot reach the server"), loading: false };
        show();
        expect(screen.getByRole("alert").textContent).toContain("Cannot reach the server");
        fireEvent.click(screen.getByRole("button", { name: "Try again" }));
        expect(fetched.refetch).toHaveBeenCalled();
    });

    it("still links to the books and orders sections", () => {
        show();
        const tiles = screen.getAllByRole("link").map((link) => link.getAttribute("href"));
        expect(tiles).toContain("/admin/books");
        expect(tiles).toContain("/admin/orders");
    });

    it("sets the tab title", () => {
        show();
        expect(document.title).toBe("Admin | Pagewise");
    });
});