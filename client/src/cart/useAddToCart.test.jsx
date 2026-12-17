// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";

const toasts = vi.hoisted(() => Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn() }));
vi.mock("react-hot-toast", () => ({ default: toasts }));
vi.mock("@/api/cart", () => ({ getCart: vi.fn(), addToCart: vi.fn(), setCartQty: vi.fn(), removeFromCart: vi.fn(), clearCart: vi.fn() }));
import { addToCart } from "@/api/cart";
import { ApiError } from "@/api/client";
import { useCartStore } from "@/store/cartStore";
import { useAddToCart } from "./useAddToCart";

const book = { _id: "b1", title: "The Hobbit" };
const cartWith = (qty) => ({ items: [{ bookId: "b1", qty }], totals: { itemCount: qty } });

let result;
function Probe({ qty }) {
    const addBook = useAddToCart();
    return (
        <button
            type="button"
            onClick={async () => {
                result = await addBook(book, qty);
            }}
        >
            add
        </button>
    );
}
function LoginPage() {
    const { state } = useLocation();
    return <p>login page, back to {state?.from?.pathname}</p>;
}
const show = (qty) =>
    render(
        <MemoryRouter initialEntries={["/shop"]}>
            <Routes>
                <Route path="/shop" element={<Probe qty={qty} />} />
                <Route path="/login" element={<LoginPage />} />
            </Routes>
        </MemoryRouter>,
    );
const click = () => fireEvent.click(screen.getByRole("button", { name: "add" }));

beforeEach(() => {
    result = undefined;
    addToCart.mockReset();
    toasts.mockReset();
    toasts.success.mockReset();
    toasts.error.mockReset();
    useCartStore.getState().reset();
});
afterEach(cleanup);

describe("useAddToCart", () => {
    it("adds one copy by default, says so, puts it in the store and resolves true", async () => {
        addToCart.mockResolvedValue(cartWith(1));
        show();
        click();
        await waitFor(() => expect(result).toBe(true));
        expect(addToCart).toHaveBeenCalledWith("b1", 1);
        expect(toasts.success).toHaveBeenCalledWith("Added “The Hobbit” to your cart");
        expect(useCartStore.getState().totals.itemCount).toBe(1);
    });

    it("words several copies plainly", async () => {
        addToCart.mockResolvedValue(cartWith(3));
        show(3);
        click();
        await waitFor(() => expect(toasts.success).toHaveBeenCalledWith("Added 3 copies of “The Hobbit” to your cart"));
    });

    it("says so when the server gave fewer than asked for, because of the cap", async () => {
        useCartStore.setState({ items: [{ bookId: "b1", qty: 9 }] });
        addToCart.mockResolvedValue(cartWith(10));
        show(3);
        click();
        await waitFor(() => expect(toasts).toHaveBeenCalledWith("Your cart holds 10, the most you can buy"));
    });

    it("sends a visitor who is not logged in (401) to the login page, remembering this page", async () => {
        addToCart.mockRejectedValue(new ApiError("Unauthorized", { status: 401, code: "UNAUTHORIZED" }));
        show();
        click();
        expect(await screen.findByText("login page, back to /shop")).toBeTruthy();
        expect(toasts).toHaveBeenCalledWith("Log in to add books to your cart");
        expect(result).toBe(false);
    });

    it("shows the server's message for any other failure and resolves false", async () => {
        addToCart.mockRejectedValue(new ApiError("This book is sold out", { status: 409, code: "OUT_OF_STOCK" }));
        show();
        click();
        await waitFor(() => expect(toasts.error).toHaveBeenCalledWith("This book is sold out"));
        expect(result).toBe(false);
        expect(screen.queryByText(/login page/)).toBeNull();
    });
});