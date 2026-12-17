import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { cartQty, useCartStore } from "@/store/cartStore";

/**
 * Returns addBook(book, qty = 1): puts the book in the cart and tells the shopper what happened.
 * It resolves true when the book went in, false when it did not (a toast says why). A visitor who
 * is not logged in gets a 401 from the server and is sent to the login page, then brought back.
 * The server caps a line at 10 and at the stock, so when it gives fewer than asked for we say so.
 */
export function useAddToCart() {
    const navigate = useNavigate();
    const location = useLocation();

    return useCallback(
        async (book, qty = 1) => {
            const before = cartQty(useCartStore.getState().items, book._id);
            try {
                const cart = await useCartStore.getState().add(book._id, qty);
                toast.success(`Added ${qty > 1 ? `${qty} copies of ` : ""}“${book.title}” to your cart`);
                const now = cartQty(cart.items, book._id);
                if (now < before + qty) toast(`Your cart holds ${now}, the most you can buy`);
                return true;
            } catch (error) {
                if (error.status === 401) {
                    toast("Log in to add books to your cart");
                    navigate("/login", { state: { from: location } });
                } else {
                    toast.error(error.message || "Could not add to your cart");
                }
                return false;
            }
        },
        [navigate, location],
    );
}