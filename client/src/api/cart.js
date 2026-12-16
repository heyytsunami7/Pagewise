import { apiFetch } from "./client";

// The cart API. Every call needs a logged-in user (apiFetch attaches the token) and resolves with
// the whole cart as it is now: { items, totals }. Each item has bookId, qty, book (title, price,
// cover...), availableQty, unavailable and lineTotalPaise; totals has itemCount, subtotalPaise,
// shippingPaise, totalPaise and freeShippingRemainingPaise. The server works all of it out.
const line = (bookId) => `/cart/items/${encodeURIComponent(bookId)}`;

export const getCart = (signal) => apiFetch("/cart", { signal });

// Put a book in the cart, or add more copies of it (the server caps the line at 10 and at the stock).
export const addToCart = (bookId, qty = 1) => apiFetch("/cart/items", { method: "POST", body: { bookId, qty } });

// Set the number of copies of a book already in the cart. Rejects with a 409 if the shelf holds fewer.
export const setCartQty = (bookId, qty) => apiFetch(line(bookId), { method: "PUT", body: { qty } });

export const removeFromCart = (bookId) => apiFetch(line(bookId), { method: "DELETE" });

export const clearCart = () => apiFetch("/cart", { method: "DELETE" });