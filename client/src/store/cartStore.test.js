import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/api/cart", () => ({
    getCart: vi.fn(),
    addToCart: vi.fn(),
    setCartQty: vi.fn(),
    removeFromCart: vi.fn(),
    clearCart: vi.fn(),
}));
import * as api from "@/api/cart";
import { useCartStore, cartQty, EMPTY_TOTALS } from "./cartStore";

const totals = (itemCount) => ({ itemCount, subtotalPaise: itemCount * 1000, shippingPaise: 0, totalPaise: itemCount * 1000, freeShippingRemainingPaise: 0 });
const cartOf = (...lines) => ({
    items: lines.map(([bookId, qty]) => ({ bookId, qty })),
    totals: totals(lines.reduce((n, [, qty]) => n + qty, 0)),
});
const state = () => useCartStore.getState();

// a promise the test settles by hand, to answer requests out of order
function deferred() {
    let resolve;
    let reject;
    const promise = new Promise((res, rej) => {
        resolve = res;
        reject = rej;
    });
    return { promise, resolve, reject };
}

beforeEach(() => {
    Object.values(api).forEach((fn) => fn.mockReset());
    state().reset();
});

describe("cartStore", () => {
    it("starts empty", () => {
        expect(state().items).toEqual([]);
        expect(state().totals).toEqual(EMPTY_TOTALS);
        expect(state().loading).toBe(false);
        expect(state().error).toBeNull();
    });

    it("load puts the server's cart in the store, and is busy while it waits", async () => {
        const wait = deferred();
        api.getCart.mockReturnValue(wait.promise);
        const loading = state().load();
        expect(state().loading).toBe(true);
        wait.resolve(cartOf(["a", 2]));
        await loading;
        expect(state().loading).toBe(false);
        expect(state().items).toEqual([{ bookId: "a", qty: 2 }]);
        expect(state().totals.itemCount).toBe(2);
    });

    it("load keeps the error instead of throwing, and clears it on the next success", async () => {
        const error = new Error("offline");
        api.getCart.mockRejectedValueOnce(error);
        await state().load();
        expect(state().error).toBe(error);
        expect(state().loading).toBe(false);
        api.getCart.mockResolvedValueOnce(cartOf(["a", 1]));
        await state().load();
        expect(state().error).toBeNull();
    });

    it("add sends the book and quantity, stores the cart and resolves with it", async () => {
        api.addToCart.mockResolvedValue(cartOf(["a", 3]));
        const cart = await state().add("a", 3);
        expect(api.addToCart).toHaveBeenCalledWith("a", 3);
        expect(cart.totals.itemCount).toBe(3);
        expect(state().items).toEqual([{ bookId: "a", qty: 3 }]);
    });

    it("add asks for one copy by default", async () => {
        api.addToCart.mockResolvedValue(cartOf(["a", 1]));
        await state().add("a");
        expect(api.addToCart).toHaveBeenCalledWith("a", 1);
    });

    it("add, setQty, remove and clear each store the cart the server answers with", async () => {
        api.setCartQty.mockResolvedValue(cartOf(["a", 4]));
        await state().setQty("a", 4);
        expect(api.setCartQty).toHaveBeenCalledWith("a", 4);
        expect(state().totals.itemCount).toBe(4);

        api.removeFromCart.mockResolvedValue(cartOf());
        await state().remove("a");
        expect(api.removeFromCart).toHaveBeenCalledWith("a");
        expect(state().items).toEqual([]);

        api.addToCart.mockResolvedValue(cartOf(["b", 1]));
        await state().add("b");
        api.clearCart.mockResolvedValue(cartOf());
        await state().clear();
        expect(state().items).toEqual([]);
    });

    it("rejects with the server's error and leaves the cart as it was", async () => {
        api.addToCart.mockResolvedValueOnce(cartOf(["a", 1]));
        await state().add("a");
        const error = Object.assign(new Error("Only 1 in stock"), { status: 409, details: { available: 1 } });
        api.setCartQty.mockRejectedValue(error);
        await expect(state().setQty("a", 5)).rejects.toBe(error);
        expect(state().items).toEqual([{ bookId: "a", qty: 1 }]);
    });

    it("a slow older answer never replaces a newer one", async () => {
        const first = deferred();
        const second = deferred();
        api.addToCart.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
        const a = state().add("a");
        const b = state().add("a");
        second.resolve(cartOf(["a", 2]));
        await b;
        first.resolve(cartOf(["a", 1]));
        await a;
        expect(state().items).toEqual([{ bookId: "a", qty: 2 }]);
    });

    it("a failed request does not stop an earlier one from being used", async () => {
        const slow = deferred();
        api.getCart.mockReturnValue(slow.promise);
        const loading = state().load();
        api.addToCart.mockRejectedValue(new Error("nope"));
        await expect(state().add("x")).rejects.toThrow("nope");
        slow.resolve(cartOf(["a", 1]));
        await loading;
        expect(state().items).toEqual([{ bookId: "a", qty: 1 }]);
    });

    it("reset empties the cart and ignores a request still on its way", async () => {
        const slow = deferred();
        api.getCart.mockReturnValue(slow.promise);
        const loading = state().load();
        state().reset();
        slow.resolve(cartOf(["a", 5]));
        await loading;
        expect(state().items).toEqual([]);
        expect(state().totals).toEqual(EMPTY_TOTALS);
        expect(state().loading).toBe(false);
    });
});

describe("cartQty", () => {
    it("says how many copies of a book are in the cart, 0 when none", () => {
        const items = [{ bookId: "a", qty: 3 }];
        expect(cartQty(items, "a")).toBe(3);
        expect(cartQty(items, "b")).toBe(0);
        expect(cartQty([], "a")).toBe(0);
    });
});