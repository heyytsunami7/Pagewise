// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

const toasts = vi.hoisted(() => Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn() }));
vi.mock("react-hot-toast", () => ({ default: toasts }));
vi.mock("@/api/cart", () => ({ getCart: vi.fn(), addToCart: vi.fn(), setCartQty: vi.fn(), removeFromCart: vi.fn(), clearCart: vi.fn() }));
import { addToCart } from "@/api/cart";
import { useCartStore } from "@/store/cartStore";
vi.mock("@/cart/flyToCart", () => ({ flyToCart: vi.fn() }));
import { flyToCart } from "@/cart/flyToCart";
import BookCard from "./BookCard";

const book = { _id: "b1", title: "The Hobbit", authors: ["J. R. R. Tolkien"], pricePaise: 44900, stock: 12 };
const show = (props) =>
    render(
        <MemoryRouter>
            <BookCard book={book} {...props} />
        </MemoryRouter>,
    );
const button = (name) => screen.getByRole("button", { name });

beforeEach(() => {
    addToCart.mockReset();
    toasts.mockReset();
    toasts.success.mockReset();
    flyToCart.mockReset();
    useCartStore.getState().reset();
});
afterEach(() => {
    vi.useRealTimers();
    cleanup();
});

describe("BookCard quick add", () => {
    it("adds one copy to the cart, and says Added for a moment", async () => {
        vi.useFakeTimers();
        addToCart.mockResolvedValue({ items: [{ bookId: "b1", qty: 1 }], totals: { itemCount: 1 } });
        show();
        await act(async () => fireEvent.click(button("Add to cart")));
        expect(addToCart).toHaveBeenCalledWith("b1", 1);
        expect(useCartStore.getState().totals.itemCount).toBe(1);
        expect(button("Added ✓").className).toContain("pop");
        act(() => vi.advanceTimersByTime(1200));
        expect(button("Add to cart")).toBeTruthy();
    });

    it("locks the button while the request is on its way", async () => {
        let finish;
        addToCart.mockReturnValue(new Promise((resolve) => (finish = resolve)));
        show();
        fireEvent.click(button("Add to cart"));
        expect(button("Add to cart").disabled).toBe(true);
        finish({ items: [{ bookId: "b1", qty: 1 }], totals: { itemCount: 1 } });
        await waitFor(() => expect(button("Added ✓").disabled).toBe(false));
        expect(addToCart).toHaveBeenCalledTimes(1);
    });

    it("does not say Added when the book could not be added", async () => {
        addToCart.mockRejectedValue(new Error("This book is sold out"));
        show();
        fireEvent.click(button("Add to cart"));
        await waitFor(() => expect(toasts.error).toHaveBeenCalledWith("This book is sold out"));
        expect(button("Add to cart").disabled).toBe(false);
        expect(screen.queryByRole("button", { name: "Added ✓" })).toBeNull();
    });

    it("hands the book to onAdd instead when one is given, and shows Added if it resolves true", async () => {
        const onAdd = vi.fn().mockResolvedValue(true);
        show({ onAdd });
        fireEvent.click(button("Add to cart"));
        await waitFor(() => expect(button("Added ✓")).toBeTruthy());
        expect(onAdd).toHaveBeenCalledWith(book);
        expect(addToCart).not.toHaveBeenCalled();
    });

    it("a sold-out book cannot be added", () => {
        show({ book: { ...book, stock: 0 } });
        expect(button("Sold out").disabled).toBe(true);
    });

    it("flies the cover to the cart once the book is in", async () => {
        addToCart.mockResolvedValueOnce({ items: [{ bookId: "b1", qty: 1 }], totals: { itemCount: 1 } });
        const { container } = show();
        await act(async () => fireEvent.click(button("Add to cart")));
        expect(flyToCart).toHaveBeenCalledTimes(1);
        expect(flyToCart.mock.calls[0][0]).toBe(container.querySelector("div[class*='preserve-3d']").firstElementChild);
    });

    it("does not fly anything when adding fails", async () => {
        addToCart.mockRejectedValue(new Error("This book is sold out"));
        show();
        await act(async () => fireEvent.click(button("Add to cart")));
        expect(flyToCart).not.toHaveBeenCalled();
    });
});