// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import MyOrders from "./MyOrders";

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

const order = (n, over = {}) => ({
    orderNumber: `BS-0000000${n}`,
    status: "paid",
    createdAt: "2026-12-18T10:00:00.000Z",
    paidAt: "2026-12-18T10:02:00.000Z",
    shippingAddress: { name: "Asha Rao" },
    totals: { totalPaise: 34900 },
    items: [{ bookId: `b${n}`, title: `Book ${n}`, qty: 1 }],
    ...over,
});
const list = (orders, over = {}) => ({ orders, total: orders.length, page: 1, limit: 10, totalPages: 1, ...over });
const show = (url = "/orders") =>
    render(
        <MemoryRouter initialEntries={[url]}>
            <MyOrders />
            <Where />
        </MemoryRouter>,
    );
const last = () => fetched.calls[fetched.calls.length - 1];

beforeEach(() => {
    fetched.calls = [];
    fetched.refetch = vi.fn();
    fetched.result = { data: list([order(2), order(1)]), error: null, loading: false };
    window.scrollTo = vi.fn();
});
afterEach(cleanup);

describe("MyOrders", () => {
    it("asks for the first page, and shows an order card for each order", () => {
        show();
        expect(last()).toEqual({ path: "/orders", query: { page: 1 } });
        expect(screen.getByRole("heading", { name: "My orders" })).toBeTruthy();
        const cards = screen.getAllByRole("article");
        expect(cards.map((card) => card.getAttribute("aria-label"))).toEqual(["Order BS-00000002", "Order BS-00000001"]);
        expect(within(cards[0]).getByText("Book 2")).toBeTruthy();
    });

    it("reads the page from the address, and ignores a page that makes no sense", () => {
        show("/orders?page=3");
        expect(last().query).toEqual({ page: 3 });
        cleanup();
        for (const bad of ["abc", "0", "-2", "1.5", "5000"]) {
            show(`/orders?page=${bad}`);
            expect(last().query).toEqual({ page: 1 });
            cleanup();
        }
    });

    it("shows grey blocks while the first load is on its way", () => {
        fetched.result = { data: null, error: null, loading: true };
        const { container } = show();
        expect(container.querySelectorAll("[aria-hidden='true']").length).toBeGreaterThan(0);
        expect(screen.queryByRole("article")).toBeNull();
    });

    it("shows the error, with a way to try again, when the first load fails", () => {
        fetched.result = { data: null, error: new Error("Cannot reach the server"), loading: false };
        show();
        expect(screen.getByRole("alert").textContent).toContain("Cannot reach the server");
        fireEvent.click(screen.getByRole("button", { name: "Try again" }));
        expect(fetched.refetch).toHaveBeenCalled();
    });

    it("keeps the orders on screen, with the error above them, when a later load fails", () => {
        fetched.result = { data: list([order(1)]), error: new Error("Request failed (500)"), loading: false };
        show();
        expect(screen.getByRole("alert").textContent).toContain("Request failed (500)");
        expect(screen.getAllByRole("article")).toHaveLength(1);
    });

    it("says there are no orders yet, with a way to the shop", () => {
        fetched.result = { data: list([], { total: 0, totalPages: 0 }), error: null, loading: false };
        show();
        expect(screen.getByText("No orders yet")).toBeTruthy();
        expect(screen.getByRole("link", { name: "Browse the shop" }).getAttribute("href")).toBe("/shop");
    });

    it("leads back to the first page from one past the end", () => {
        fetched.result = { data: list([], { total: 12, page: 9, totalPages: 2 }), error: null, loading: false };
        show("/orders?page=9");
        expect(screen.getByText("Nothing on this page")).toBeTruthy();
        expect(screen.getByText("You have 12 orders in all.")).toBeTruthy();
        expect(screen.getByRole("link", { name: "Back to your latest orders" }).getAttribute("href")).toBe("/orders");
    });

    it("pages with the address: the next page goes into ?page=, and the first page leaves it clean", () => {
        fetched.result = { data: list([order(1)], { total: 25, totalPages: 3 }), error: null, loading: false };
        show();
        fireEvent.click(screen.getByRole("button", { name: "Next page" }));
        expect(screen.getByTestId("where").textContent).toBe("?page=2");
        expect(window.scrollTo).toHaveBeenCalledWith({ top: 0 });
        fireEvent.click(screen.getByRole("button", { name: "Page 1" }));
        expect(screen.getByTestId("where").textContent).toBe("");
    });

    it("dims the list while a new page loads", () => {
        fetched.result = { data: list([order(1)]), error: null, loading: true };
        show();
        expect(screen.getByRole("article").parentElement.getAttribute("aria-busy")).toBe("true");
    });
});