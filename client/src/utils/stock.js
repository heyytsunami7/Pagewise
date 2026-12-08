// At or below this many copies, a book is shown as "Only N left".
export const LOW_STOCK = 5;

/**
 * What to tell the shopper about a book's stock: { key: "in" | "low" | "out", label }.
 * Anything that is not a positive number (0, missing, negative) counts as sold out.
 */
export function stockStatus(stock) {
    if (!(stock > 0)) return { key: "out", label: "Sold out" };
    if (stock <= LOW_STOCK) return { key: "low", label: `Only ${stock} left` };
    return { key: "in", label: "In stock" };
}