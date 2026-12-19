import { apiFetch } from "./client";

// The admin side of the orders API. Listing is done with useFetch("/admin/orders", query) on the
// page that shows them.

// Move an order one step on: "shipped" (from paid) or "delivered" (from shipped). Resolves with the order.
export async function setOrderStatus(orderNumber, status) {
    return (await apiFetch(`/admin/orders/${encodeURIComponent(orderNumber)}`, { method: "PATCH", body: { status } })).order;
}