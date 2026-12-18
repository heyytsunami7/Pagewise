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
vi.mock("./flyToCart", () => ({ flyToCart: vi.fn() }));
import { flyToCart } from "./flyToCart";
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
                <Route path="/checkout" element={<p>checkout page</p>} />
            </Routes>
        </MemoryRouter>,
    );
const qtyShown = () => screen.getByLabelText("Copies").textContent;
const more = () => fireEvent.click(screen.getByRole("button", { name: "More copies" }));
const fewer = () => fireEvent.click(screen.getByRole("button", { name: "Fewer copies" }));
const buy = () => fireEvent.click(screen.getByRole("button", { name: /Buy now|Adding/ }));
const add = () => fireEvent.click(screen.getByRole("button", { name: /Add to cart|Adding/ }));

beforeEach(() => {
    addToCart.mockReset();
    flyToCart.mockReset();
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
        await waitFor(() => expect(qtyShown()).toBe("1"));
        expect(screen.getByText("3 in your cart")).toBeTruthy();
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

    it("keeps the chosen quantity when adding fails", async () => {
        addToCart.mockRejectedValue(new ApiError("This book is sold out", { status: 409, code: "OUT_OF_STOCK" }));
        show();
        more();
        add();
        await waitFor(() => expect(toasts.error).toHaveBeenCalledWith("This book is sold out"));
        expect(qtyShown()).toBe("2");
        expect(screen.getByRole("button", { name: "Add to cart" }).disabled).toBe(false);
    });

    it("sends a visitor who is not logged in (the server says 401) to the login page, remembering this page", async () => {
        addToCart.mockRejectedValue(new ApiError("Unauthorized", { status: 401, code: "UNAUTHORIZED" }));
        show();
        add();
        expect(await screen.findByText("login page, back to /book/b1")).toBeTruthy();
    });

    it("shows nothing about the cart when the book is not in it", () => {
        show();
        expect(screen.queryByText(/in your cart/)).toBeNull();
    });

    it("flies the book cover to the cart when the book goes in, and not when it fails", async () => {
        const cover = document.createElement("div");
        cover.setAttribute("data-book-cover", "");
        document.body.appendChild(cover);
        addToCart.mockResolvedValueOnce(cartWith(1));
        show();
        add();
        await waitFor(() => expect(flyToCart).toHaveBeenCalledWith(cover));
        addToCart.mockRejectedValueOnce(new ApiError("This book is sold out", { status: 409, code: "OUT_OF_STOCK" }));
        flyToCart.mockClear();
        add();
        await waitFor(() => expect(toasts.error).toHaveBeenCalled());
        expect(flyToCart).not.toHaveBeenCalled();
        cover.remove();
    });

    it("Buy now adds the chosen quantity and goes to checkout, without the flying cover", async () => {
        addToCart.mockResolvedValue(cartWith(2));
        show();
        more();
        buy();
        expect(await screen.findByText("checkout page")).toBeTruthy();
        expect(addToCart).toHaveBeenCalledWith("b1", 2);
        expect(flyToCart).not.toHaveBeenCalled();
    });

    it("Buy now stays on the book when it could not be added", async () => {
        addToCart.mockRejectedValue(new ApiError("This book is sold out", { status: 409, code: "OUT_OF_STOCK" }));
        show();
        buy();
        await waitFor(() => expect(toasts.error).toHaveBeenCalledWith("This book is sold out"));
        expect(screen.queryByText("checkout page")).toBeNull();
        expect(screen.getByRole("button", { name: "Buy now" }).disabled).toBe(false);
    });

    it("locks both buttons while a book is being added, and says Adding on the one that was pressed", async () => {
        let finish;
        addToCart.mockReturnValue(new Promise((resolve) => (finish = resolve)));
        show();
        buy();
        expect(screen.getByRole("button", { name: "Adding…" }).disabled).toBe(true);
        expect(screen.getByRole("button", { name: "Add to cart" }).disabled).toBe(true);
        finish(cartWith(1));
        expect(await screen.findByText("checkout page")).toBeTruthy();
    });

    it("has no Buy now for a sold-out book", () => {
        show({ stock: 0 });
        expect(screen.queryByRole("button", { name: "Buy now" })).toBeNull();
    });
});