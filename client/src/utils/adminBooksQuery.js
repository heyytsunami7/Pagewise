import { CATEGORIES } from "@/constants";

// Like the shop, the admin book list keeps its state in the address bar
// (/admin/books?status=archived&category=Fantasy&page=2), so a view can be bookmarked and the
// back button works. These functions turn the address into the list's state, the state into an
// API request, and a change (the admin picked a status) into the new address.

export const ADMIN_PAGE_SIZE = 20;

export const STATUS_OPTIONS = [
    { value: "active", label: "Active" },
    { value: "archived", label: "Archived" },
    { value: "all", label: "All" },
];

export const ADMIN_SORT_OPTIONS = [
    { value: "newest", label: "Newest" },
    { value: "title", label: "Title A to Z" },
    { value: "price_asc", label: "Price: low to high" },
    { value: "price_desc", label: "Price: high to low" },
    { value: "stock_asc", label: "Stock: lowest first" },
];

const STATUSES = STATUS_OPTIONS.map((option) => option.value);
const SORTS = ADMIN_SORT_OPTIONS.map((option) => option.value);

/**
 * The list's state from the address's query string. Anything unknown or out of range is ignored
 * rather than trusted. Returns { page, q, status, category, sort }, with the server's defaults
 * (active books, newest first) filled in.
 */
export function readAdminParams(params) {
    const page = Number(params.get("page"));
    const status = params.get("status");
    const category = params.get("category");
    const sort = params.get("sort");
    return {
        page: Number.isInteger(page) && page >= 1 && page <= 1000 ? page : 1,
        q: (params.get("q") ?? "").trim().slice(0, 100),
        status: STATUSES.includes(status) ? status : "active",
        category: CATEGORIES.includes(category) ? category : "",
        sort: SORTS.includes(sort) ? sort : "newest",
    };
}

// The query for GET /admin/books. Empty values are left out by the API client.
export function adminApiQuery({ page, q, status, category, sort }) {
    return { page, limit: ADMIN_PAGE_SIZE, q, status, category, sort };
}

/**
 * The new query string after the admin changes something, e.g. withAdminParams(params, { status: "all" }).
 * Changing anything but the page goes back to page 1. Values that match the defaults are dropped,
 * so the address stays short.
 */
export function withAdminParams(params, changes) {
    const next = { ...readAdminParams(params), ...changes };
    if (!("page" in changes)) next.page = 1;

    const out = new URLSearchParams();
    if (next.q) out.set("q", next.q);
    if (next.status !== "active") out.set("status", next.status);
    if (next.category) out.set("category", next.category);
    if (next.sort !== "newest") out.set("sort", next.sort);
    if (next.page > 1) out.set("page", String(next.page));
    return out;
}   