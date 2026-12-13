import { CATEGORIES } from "@/constants";

// The shop keeps its state in the address bar (/shop?category=Fantasy&sort=price_asc&page=2),
// so a filtered page can be bookmarked, shared and reached with the back button.
// These functions turn that address into the shop's state, the state into an API request,
// and a change (the visitor picked a category) into the new address.

const SORT_VALUES = ["newest", "title", "price_asc", "price_desc", "relevance"];

// What the sort menu offers. "Best match" only makes sense while there is a search.
export const SORT_OPTIONS = [
    { value: "relevance", label: "Best match", onlyWithSearch: true },
    { value: "newest", label: "Newest" },
    { value: "title", label: "Title A to Z" },
    { value: "price_asc", label: "Price: low to high" },
    { value: "price_desc", label: "Price: high to low" },
];

export const PAGE_SIZE = 12;

/**
 * The shop's state from the address's query string. Anything unknown or out of range is
 * ignored rather than trusted: a hand-edited ?category=Nonsense just means "all categories".
 * Returns { page, q, category, sort, inStock }; sort is "" when the visitor has not chosen one.
 */
export function readShopParams(params) {
    const page = Number(params.get("page"));
    const q = (params.get("q") ?? "").trim().slice(0, 100);
    const category = params.get("category");
    const sort = params.get("sort");
    return {
        page: Number.isInteger(page) && page >= 1 && page <= 1000 ? page : 1,
        q,
        category: CATEGORIES.includes(category) ? category : "",
        sort: SORT_VALUES.includes(sort) && (sort !== "relevance" || q) ? sort : "",
        inStock: params.get("inStock") === "1",
    };
}

// The query for GET /books. Empty values are left out; the server picks the default sort.
export function shopApiQuery({ page, q, category, sort, inStock }) {
    return { page, limit: PAGE_SIZE, q, category, sort, inStock: inStock ? 1 : undefined };
}

/**
 * The new query string after the visitor changes something, e.g. withShopParams(params, { category: "Fantasy" }).
 * Changing anything but the page goes back to page 1 (page 4 of the old list means nothing in the
 * new one). Values that match the defaults are dropped, so the address stays short.
 */
export function withShopParams(params, changes) {
    const next = { ...readShopParams(params), ...changes };
    if (!("page" in changes)) next.page = 1;
    if (!next.q) next.q = "";
    if (next.sort === "relevance" && !next.q) next.sort = "";

    const out = new URLSearchParams();
    if (next.q) out.set("q", next.q);
    if (next.category) out.set("category", next.category);
    if (next.sort) out.set("sort", next.sort);
    if (next.inStock) out.set("inStock", "1");
    if (next.page > 1) out.set("page", String(next.page));
    return out;
}


// Where a search box sends the visitor: /shop?q=dracula, or the plain /shop for an empty box.
export function shopSearchPath(q) {
    return q ? `/shop?q=${encodeURIComponent(q)}` : "/shop";
}