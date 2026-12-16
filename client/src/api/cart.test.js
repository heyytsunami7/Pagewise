import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("./client", async () => {
    const actual = await vi.importActual("./client");
    return { ...actual, apiFetch: vi.fn() };
});
import { apiFetch, ApiError } from "./client";
import { getCart, addToCart, setCartQty, removeFromCart, clearCart } from "./cart";

const cart = { items: [], totals: { itemCount: 0 } };
const id = "65a1b2c3d4e5f60718293a4b";

beforeEach(() => {
    apiFetch.mockReset();
    apiFetch.mockResolvedValue(cart);
});

describe("cart API", () => {
    it("reads the cart, passing the abort signal on", async () => {
        const { signal } = new AbortController();
        await expect(getCart(signal)).resolves.toBe(cart);
        expect(apiFetch).toHaveBeenCalledWith("/cart", { signal });
    });

    it("adds a book, one copy unless told otherwise", async () => {
        await addToCart(id);
        expect(apiFetch).toHaveBeenCalledWith("/cart/items", { method: "POST", body: { bookId: id, qty: 1 } });
        await addToCart(id, 3);
        expect(apiFetch).toHaveBeenLastCalledWith("/cart/items", { method: "POST", body: { bookId: id, qty: 3 } });
    });

    it("sets a quantity on the book's line", async () => {
        await expect(setCartQty(id, 4)).resolves.toBe(cart);
        expect(apiFetch).toHaveBeenCalledWith(`/cart/items/${id}`, { method: "PUT", body: { qty: 4 } });
    });

    it("removes one book, or everything", async () => {
        await removeFromCart(id);
        expect(apiFetch).toHaveBeenCalledWith(`/cart/items/${id}`, { method: "DELETE" });
        await clearCart();
        expect(apiFetch).toHaveBeenLastCalledWith("/cart", { method: "DELETE" });
    });

    it("makes an id safe to put in the path", async () => {
        await removeFromCart("a/b?c");
        expect(apiFetch.mock.calls[0][0]).toBe("/cart/items/a%2Fb%3Fc");
    });

    it("lets the server's errors through, such as 409 out of stock with how many are left", async () => {
        const error = new ApiError("Only 3 in stock", { status: 409, code: "OUT_OF_STOCK", details: { available: 3 } });
        apiFetch.mockRejectedValue(error);
        await expect(setCartQty(id, 9)).rejects.toBe(error);
    });
});