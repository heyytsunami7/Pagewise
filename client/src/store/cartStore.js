import { create } from "zustand";
import * as cartApi from "@/api/cart";

export const EMPTY_TOTALS = Object.freeze({
    itemCount: 0,
    subtotalPaise: 0,
    shippingPaise: 0,
    totalPaise: 0,
    freeShippingRemainingPaise: 0,
});

// Every request takes a number. An answer is used only if it is newer than the last one used, so
// a slow reply can never put an old cart back on screen (add, add, then the first reply arrives late).
let issued = 0;
let applied = 0;

/**
 * The shopper's cart, kept in step with the server. The server works out the prices and totals;
 * this only holds what it last said.
 *   const { items, totals } = useCartStore();   totals.itemCount is the navbar badge
 *   await useCartStore.getState().add(book._id, 2);
 * load, add, setQty, remove and clear resolve with the new cart and reject with the server's
 * ApiError (for example a 409 with details.available), so the caller can show a message.
 * useCartSync loads it when someone logs in and empties it when they log out.
 */
export const useCartStore = create((set) => {
    const apply = (mine, cart) => {
        if (mine > applied) {
            applied = mine;
            set({ items: cart.items, totals: cart.totals, loading: false, error: null });
        }
        return cart;
    };
    const change = (call) => {
        const mine = ++issued;
        return call().then((cart) => apply(mine, cart));
    };

    return {
        items: [],
        totals: EMPTY_TOTALS,
        loading: false,
        error: null, // why the last load failed, or null

        async load() {
            set({ loading: true, error: null });
            try {
                await change(() => cartApi.getCart());
            } catch (error) {
                set({ error });
            } finally {
                set({ loading: false });
            }
        },
        add: (bookId, qty = 1) => change(() => cartApi.addToCart(bookId, qty)),
        setQty: (bookId, qty) => change(() => cartApi.setCartQty(bookId, qty)),
        remove: (bookId) => change(() => cartApi.removeFromCart(bookId)),
        clear: () => change(() => cartApi.clearCart()),

        // Logged out: forget the cart, and ignore any request still on its way.
        reset() {
            applied = issued;
            set({ items: [], totals: EMPTY_TOTALS, loading: false, error: null });
        },
    };
});

// How many copies of a book are in the cart (0 if none).
export const cartQty = (items, bookId) => items.find((item) => item.bookId === bookId)?.qty ?? 0;