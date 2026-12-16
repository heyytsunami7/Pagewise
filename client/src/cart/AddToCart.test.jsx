// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";

const auth = vi.hoisted(() => ({ user: null }));
vi.mock("@/store/authStore", () => ({ useAuthStore: (select) => select({ user: auth.user }) }));
const toasts = vi.hoisted(() => Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn() }));
vi.mock("react-hot-toast", () => ({ default: toasts }));
vi.mock("@/api/cart", () => ({ getCart: vi.fn(), addToCart: vi.fn(), setCartQty: vi.fn(), removeFromCart: vi.fn(), clearCart: vi.fn() }));
import { addToCart } from "@/api/cart";
import { useCartStore } from "@/store/cartStore";
import AddToCart from "./AddToCart";

const book = { _id: "b1", title: "The Hobbit", stock: 12 };
const cartWith = (qty) => ({ items: [{ bookId: "b1", qty }], totals: { itemCount: qty } });

function LoginPage() {
    const { state } = useLocation();
    return <p>login page, back to {state?.from?.pathname}</p>;
}
const show = (over = {}) =>
    render(
        <MemoryRouter initialEntries={["/book/b1"]}>
            <Routes>
                <Route path="/book/:id" element={<AddToCart book={{ ...book, ...over }} />} />
                <Route path="/login" element={<LoginPage />} />
            </Routes>
        </MemoryRouter>,
    );
const qtyShown = () => screen.getByLabelText("Copies").textContent;
const more = () => fireEvent.click(screen.getByRole("button", { name: "More copies" }));
const fewer = () => fireEvent.click(screen.getByRole("button", { name: "Fewer copies" }));
const add = () => fireEvent.click(screen.getByRole("button", { name: /Add to cart|Adding/ }));

beforeEach(() => {
    auth.user = { uid: "u1" };
    addToCart.mockReset();
    toasts.mockReset();
    toasts.success.mockReset();
    toasts.error.mockReset();
    useCartStore.getState().reset();
});
afterEach(cleanup);

describe("AddToCart", () => {
    it("starts at one copy, and the stepper moves between 1 and the limit", () => {
        show({ stock: 3 });
        expect(qtyShown()).toBe("1");
        expect(screen.getByRole("button", { name: "Fewer copies" }).disabled).toBe(true);
        more();
        more();
        expect(qtyShown()).toBe("3");
        expect(screen.getByRole("button", { name: "More copies" }).disabled).toBe(true);
        fewer();
        expect(qtyShown()).toBe("2");
    });

    it("stops at 10 when there is more stock", () => {
        show({ stock: 500 });
        for (let i = 0; i < 20; i++) if (!screen.getByRole("button", { name: "More copies" }).disabled) more();
        expect(qtyShown()).toBe("10");
    });

    it("shows a disabled Sold out button instead of the stepper when there is no stock", () => {
        show({ stock: 0 });
        expect(screen.getByRole("button", { name: "Sold out" }).disabled).toBe(true);
        expect(screen.queryByRole("group", { name: "Quantity" })).toBeNull();
    });

    it("adds the chosen quantity, says so, puts it in the cart store and goes back to one copy", async () => {
        addToCart.mockResolvedValue(cartWith(3));
        show();
        more();
        more();
        add();
        await waitFor(() => expect(toasts.success).toHaveBeenCalledWith("Added 3 copies of “The Hobbit” to your cart"));
        expect(addToCart).toHaveBeenCalledWith("b1", 3);
        expect(useCartStore.getState().totals.itemCount).toBe(3);
        expect(qtyShown()).toBe("1");
        expect(screen.getByText("3 in your cart")).toBeTruthy();
    });

    it("words a single copy plainly", async () => {
        addToCart.mockResolvedValue(cartWith(1));
        show();
        add();
        await waitFor(() => expect(toasts.success).toHaveBeenCalledWith("Added “The Hobbit” to your cart"));
    });

    it("locks the button while adding, so one click adds once", async () => {
        let finish;
        addToCart.mockReturnValue(new Promise((resolve) => (finish = resolve)));
        show();
        add();
        expect(screen.getByRole("button", { name: "Adding…" }).disabled).toBe(true);
        finish(cartWith(1));
        await waitFor(() => expect(screen.getByRole("button", { name: "Add to cart" }).disabled).toBe(false));
        expect(addToCart).toHaveBeenCalledTimes(1);
    });

    it("says so when the server gave fewer than asked for, because of the cap", async () => {
        useCartStore.setState({ items: [{ bookId: "b1", qty: 9 }] });
        addToCart.mockResolvedValue(cartWith(10));
        show({ stock: 50 });
        more();
        more();
        add();
        await waitFor(() => expect(toasts).toHaveBeenCalledWith("Your cart holds 10, the most you can buy"));
    });

    it("shows the server's message when adding fails, and keeps the chosen quantity", async () => {
        addToCart.mockRejectedValue(new Error("This book is sold out"));
        show();
        more();
        add();
        await waitFor(() => expect(toasts.error).toHaveBeenCalledWith("This book is sold out"));
        expect(qtyShown()).toBe("2");
        expect(screen.getByRole("button", { name: "Add to cart" }).disabled).toBe(false);
    });

    it("sends a visitor who is not logged in to the login page, remembering this page", () => {
        auth.user = null;
        show();
        add();
        expect(addToCart).not.toHaveBeenCalled();
        expect(screen.getByText("login page, back to /book/b1")).toBeTruthy();
        expect(toasts).toHaveBeenCalledWith("Log in to add books to your cart");
    });

    it("shows nothing about the cart when the book is not in it", () => {
        show();
        expect(screen.queryByText(/in your cart/)).toBeNull();
    });
});