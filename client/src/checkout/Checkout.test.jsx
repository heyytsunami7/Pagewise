// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

const toasts = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("react-hot-toast", () => ({ default: toasts }));
vi.mock("@/api/cart", () => ({ getCart: vi.fn(), addToCart: vi.fn(), setCartQty: vi.fn(), removeFromCart: vi.fn(), clearCart: vi.fn() }));
vi.mock("./payForCart", () => ({ payForCart: vi.fn() }));
import { getCart } from "@/api/cart";
import { useCartDrawer } from "@/store/cartDrawerStore";
import { useCartStore } from "@/store/cartStore";
import { payForCart } from "./payForCart";
import Checkout from "./Checkout";

const line = (n, over = {}) => ({
    bookId: `b${n}`,
    qty: 1,
    unavailable: false,
    availableQty: 12,
    lineTotalPaise: 30000,
    book: { _id: `b${n}`, title: `Book ${n}`, authors: ["An Author"], pricePaise: 30000, stock: 12 },
    ...over,
});
const totals = { itemCount: 3, subtotalPaise: 60000, shippingPaise: 4900, totalPaise: 64900, freeShippingRemainingPaise: 39900 };
const cartOf = (items, t = totals) => ({ items, totals: t });
const empty = { itemCount: 0, subtotalPaise: 0, shippingPaise: 0, totalPaise: 0, freeShippingRemainingPaise: 0 };

const show = (cart = cartOf([line(1, { qty: 2, lineTotalPaise: 60000 })])) => {
    getCart.mockResolvedValue(cart);
    useCartStore.setState({ items: cart.items, totals: cart.totals });
    return render(
        <MemoryRouter>
            <Checkout />
        </MemoryRouter>,
    );
};
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const fillAddress = () => {
    type("Full name", "Asha Rao");
    type("Mobile number", "9876543210");
    type("Address", "12 Library Lane");
    type("City", "Pune");
    type("State", "Maharashtra");
    type("PIN code", "411001");
};
const pay = () => fireEvent.click(screen.getByRole("button", { name: /^Pay/ }));

beforeEach(() => {
    getCart.mockReset();
    payForCart.mockReset();
    toasts.error.mockReset();
    useCartStore.getState().reset();
    useCartDrawer.setState({ open: false });
});
afterEach(cleanup);

describe("Checkout", () => {
    it("reads the cart again on arrival, and shows the address form beside the order", async () => {
        show();
        expect(await screen.findByRole("heading", { name: "Checkout" })).toBeTruthy();
        expect(getCart).toHaveBeenCalledTimes(1);
        const order = screen.getByRole("complementary", { name: "Your order" });
        expect(within(order).getByText("Book 1")).toBeTruthy();
        expect(within(order).getAllByText("₹600")).toHaveLength(2); // the line, and the subtotal
        expect(within(order).getByText("Total").parentElement.textContent).toBe("Total₹649");
        expect(screen.getByRole("button", { name: "Pay ₹649" })).toBeTruthy();
    });

    it("says the cart is empty, with a way to the shop, instead of the form", async () => {
        show(cartOf([], empty));
        expect(await screen.findByText("Your cart is empty")).toBeTruthy();
        expect(screen.getByRole("link", { name: "Browse the shop" })).toBeTruthy();
        expect(screen.queryByRole("button", { name: /^Pay/ })).toBeNull();
    });

    it("pays with the address, then shows the order as placed and reloads the (now empty) cart", async () => {
        payForCart.mockResolvedValue({ orderNumber: "BS-1A2B3C4D", status: "paid", paidAt: "2026-12-18T10:00:00.000Z", shippingAddress: { name: "Asha Rao" }, items: [{ bookId: "b1", title: "Book 1", qty: 2 }] });
        show();
        await screen.findByRole("heading", { name: "Checkout" });
        fillAddress();
        getCart.mockResolvedValue(cartOf([], empty));
        pay();

        expect(await screen.findByRole("heading", { name: "Order placed" })).toBeTruthy();
        expect(screen.getByText("Order BS-1A2B3C4D")).toBeTruthy();
        expect(screen.getByRole("region", { name: "Library card" })).toBeTruthy();
        expect(screen.getByRole("link", { name: "Keep reading" }).getAttribute("href")).toBe("/shop");
        expect(payForCart).toHaveBeenCalledWith({ name: "Asha Rao", phone: "9876543210", line1: "12 Library Lane", line2: undefined, city: "Pune", state: "Maharashtra", pincode: "411001" });
        await waitFor(() => expect(getCart).toHaveBeenCalledTimes(2));
    });

    it("stays on the form when the shopper closes the payment window", async () => {
        payForCart.mockResolvedValue(null);
        show();
        await screen.findByRole("heading", { name: "Checkout" });
        fillAddress();
        pay();
        await waitFor(() => expect(payForCart).toHaveBeenCalled());
        await waitFor(() => expect(screen.getByRole("button", { name: "Pay ₹649" }).disabled).toBe(false));
        expect(screen.queryByRole("heading", { name: "Order placed" })).toBeNull();
    });

    it("shows a refusal and reloads the cart when a book has sold out", async () => {
        payForCart.mockRejectedValue(Object.assign(new Error("Some books in your cart are no longer available in that quantity"), { status: 409 }));
        show();
        await screen.findByRole("heading", { name: "Checkout" });
        fillAddress();
        pay();
        await waitFor(() => expect(toasts.error).toHaveBeenCalledWith("Some books in your cart are no longer available in that quantity"));
        await waitFor(() => expect(getCart).toHaveBeenCalledTimes(2));
    });

    it("warns about books that are gone or short, and opens the cart to fix it", async () => {
        show(cartOf([line(1, { qty: 5, availableQty: 2 })]));
        expect(await screen.findByText("Some books are no longer available in that quantity.")).toBeTruthy();
        fireEvent.click(screen.getByRole("button", { name: "Review your cart" }));
        expect(useCartDrawer.getState().open).toBe(true);
    });

    it("does not warn when everything can be bought", async () => {
        show();
        await screen.findByRole("heading", { name: "Checkout" });
        expect(screen.queryByText(/no longer available in that quantity/)).toBeNull();
    });
});