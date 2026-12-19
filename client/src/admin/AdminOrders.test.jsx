// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, within, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";

const api = vi.hoisted(() => ({ setOrderStatus: vi.fn() }));
vi.mock("@/api/adminOrders", () => api);
const toasts = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("react-hot-toast", () => ({ default: toasts }));
const fetched = vi.hoisted(() => ({ result: {}, calls: [], refetch: null }));
vi.mock("@/hooks/useFetch", () => ({
    useFetch: (path, query) => {
        fetched.calls.push({ path, query });
        return { refetch: fetched.refetch, ...fetched.result };
    },
}));
import AdminOrders from "./AdminOrders";

function Where() {
    const { search } = useLocation();
    return <p data-testid="where">{search}</p>;
}

const order = (n, over = {}) => ({
    orderNumber: `BS-0000000${n}`,
    status: "paid",
    createdAt: "2026-12-18T10:00:00.000Z",
    shippingAddress: { name: `Buyer ${n}`, phone: "9876543210", line1: "12 Library Lane", city: "Pune", state: "Maharashtra", pincode: "411001" },
    totals: { totalPaise: 34900 },
    items: [{ bookId: `b${n}`, title: `Book ${n}`, qty: 2 }],
    payment: { razorpayPaymentId: `pay_${n}` },
    ...over,
});
const list = (orders, over = {}) => ({ orders, total: orders.length, page: 1, limit: 20, totalPages: 1, ...over });
const show = (url = "/admin/orders") =>
    render(
        <MemoryRouter initialEntries={[url]}>
            <AdminOrders />
            <Where />
        </MemoryRouter>,
    );
const last = () => fetched.calls[fetched.calls.length - 1];
const row = (number) => screen.getByText(number).closest("tr");

beforeEach(() => {
    fetched.calls = [];
    fetched.refetch = vi.fn();
    fetched.result = { data: list([order(1), order(2, { status: "shipped" }), order(3, { status: "delivered" })]), error: null, loading: false };
    api.setOrderStatus.mockReset();
    toasts.success.mockReset();
    toasts.error.mockReset();
});
afterEach(cleanup);

describe("AdminOrders", () => {
    it("asks for the first page of every order", () => {
        show();
        expect(last()).toEqual({ path: "/admin/orders", query: { page: 1, limit: 20, status: "all" } });
        expect(screen.getByRole("status").textContent).toBe("3 orders");
        expect(document.title).toBe("Orders | Pagewise");
    });

    it("shows who to ship to, the books, the total and the status", () => {
        show();
        const first = within(row("BS-00000001"));
        expect(first.getByText("Buyer 1")).toBeTruthy();
        expect(first.getByText("12 Library Lane, Pune, Maharashtra, 411001")).toBeTruthy();
        expect(first.getByText("9876543210")).toBeTruthy();
        expect(first.getByText("Book 1 ×2")).toBeTruthy();
        expect(first.getByText("₹349")).toBeTruthy();
        expect(first.getByText("To ship")).toBeTruthy();
        expect(within(row("BS-00000003")).getByText("Delivered")).toBeTruthy();
    });

    it("reads the filter and page from the address, and ignores nonsense", () => {
        show("/admin/orders?status=shipped&page=3");
        expect(last().query).toEqual({ page: 3, limit: 20, status: "shipped" });
        cleanup();
        show("/admin/orders?status=hacked&page=-1");
        expect(last().query).toEqual({ page: 1, limit: 20, status: "all" });
    });

    it("puts the filter in the address, and goes back to page 1", () => {
        show("/admin/orders?page=2");
        fireEvent.click(within(screen.getByRole("group", { name: "Status" })).getByRole("button", { name: "To ship" }));
        expect(screen.getByTestId("where").textContent).toBe("?status=paid");
        fireEvent.click(screen.getByRole("button", { name: "All" }));
        expect(screen.getByTestId("where").textContent).toBe("");
    });

    it("has a button for the next step only: ship a paid order, deliver a shipped one, nothing for a delivered one", () => {
        show();
        expect(within(row("BS-00000001")).getByRole("button", { name: "Mark shipped: order BS-00000001" })).toBeTruthy();
        expect(within(row("BS-00000002")).getByRole("button", { name: "Mark delivered: order BS-00000002" })).toBeTruthy();
        expect(within(row("BS-00000003")).queryByRole("button")).toBeNull();
    });

    it("marks an order shipped, says so, and reloads the list", async () => {
        api.setOrderStatus.mockResolvedValue({});
        show();
        fireEvent.click(screen.getByRole("button", { name: "Mark shipped: order BS-00000001" }));
        await waitFor(() => expect(fetched.refetch).toHaveBeenCalled());
        expect(api.setOrderStatus).toHaveBeenCalledWith("BS-00000001", "shipped");
        expect(toasts.success).toHaveBeenCalledWith("Order BS-00000001 is now shipped");
    });

    it("says what went wrong, and reloads, when the server refuses", async () => {
        api.setOrderStatus.mockRejectedValue(new Error("This order is shipped, so it cannot be marked shipped"));
        show();
        fireEvent.click(screen.getByRole("button", { name: "Mark shipped: order BS-00000001" }));
        await waitFor(() => expect(toasts.error).toHaveBeenCalledWith("This order is shipped, so it cannot be marked shipped"));
        expect(fetched.refetch).toHaveBeenCalled();
    });

    it("tells the admin which payment to refund on a cancelled order", () => {
        fetched.result = { data: list([order(1, { status: "cancelled" })]), error: null, loading: false };
        show("/admin/orders?status=refund");
        const cells = within(row("BS-00000001"));
        expect(cells.getByText("Refund needed", { selector: "span" })).toBeTruthy();
        expect(cells.getByText("Refund pay_1 in Razorpay")).toBeTruthy();
        expect(cells.queryByRole("button")).toBeNull();
    });

    it("shows grey blocks while loading, the error with a retry, and an empty message", () => {
        fetched.result = { data: null, error: null, loading: true };
        const { container } = show();
        expect(container.querySelectorAll("[aria-hidden='true']").length).toBeGreaterThan(0);
        cleanup();
        fetched.result = { data: null, error: new Error("Cannot reach the server"), loading: false };
        show();
        expect(screen.getByRole("alert").textContent).toContain("Cannot reach the server");
        fireEvent.click(screen.getByRole("button", { name: "Try again" }));
        expect(fetched.refetch).toHaveBeenCalled();
        cleanup();
        fetched.result = { data: list([], { total: 0, totalPages: 0 }), error: null, loading: false };
        show();
        expect(screen.getByText("No orders here")).toBeTruthy();
    });

    it("pages with the address", () => {
        fetched.result = { data: list([order(1)], { total: 45, totalPages: 3 }), error: null, loading: false };
        show("/admin/orders?status=shipped");
        fireEvent.click(screen.getByRole("button", { name: "Next page" }));
        expect(screen.getByTestId("where").textContent).toBe("?status=shipped&page=2");
    });
});