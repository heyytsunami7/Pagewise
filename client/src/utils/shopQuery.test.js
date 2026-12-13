import { describe, it, expect } from "vitest";
import { readShopParams, shopApiQuery, shopSearchPath, withShopParams, PAGE_SIZE } from "./shopQuery";

const read = (query) => readShopParams(new URLSearchParams(query));
const change = (query, changes) => withShopParams(new URLSearchParams(query), changes).toString();

describe("readShopParams", () => {
    it("has sensible defaults for a bare /shop", () => {
        expect(read("")).toEqual({ page: 1, q: "", category: "", sort: "", inStock: false });
    });

    it("reads every filter from the address", () => {
        expect(read("q=dracula&category=Horror&sort=price_asc&inStock=1&page=3")).toEqual({
            page: 3,
            q: "dracula",
            category: "Horror",
            sort: "price_asc",
            inStock: true,
        });
    });

    it("ignores a page that is not a whole number from 1 to 1000", () => {
        for (const bad of ["0", "-2", "1.5", "abc", "1001", ""]) expect(read(`page=${bad}`).page).toBe(1);
    });

    it("ignores a category or sort the shop does not have", () => {
        expect(read("category=Nonsense").category).toBe("");
        expect(read("category[$ne]=x").category).toBe("");
        expect(read("sort=cheapest").sort).toBe("");
    });

    it("trims the search and keeps it to 100 characters", () => {
        expect(read("q=%20%20tolkien%20").q).toBe("tolkien");
        expect(read(`q=${"a".repeat(150)}`).q).toHaveLength(100);
    });

    it("allows Best match only while there is a search", () => {
        expect(read("sort=relevance").sort).toBe("");
        expect(read("q=hobbit&sort=relevance").sort).toBe("relevance");
    });

    it("treats inStock as on only for 1", () => {
        expect(read("inStock=1").inStock).toBe(true);
        for (const other of ["0", "true", "yes", ""]) expect(read(`inStock=${other}`).inStock).toBe(false);
    });
});

describe("shopApiQuery", () => {
    it("asks for one page of 12, and leaves out what is not chosen", () => {
        const query = shopApiQuery(read("category=Fantasy&page=2"));
        expect(query).toEqual({ page: 2, limit: PAGE_SIZE, q: "", category: "Fantasy", sort: "", inStock: undefined });
        expect(PAGE_SIZE).toBe(12);
    });

    it("turns the in-stock switch into the server's flag", () => {
        expect(shopApiQuery(read("inStock=1")).inStock).toBe(1);
    });
});

describe("withShopParams", () => {
    it("adds a filter to the address", () => {
        expect(change("", { category: "Fantasy" })).toBe("category=Fantasy");
        expect(change("category=Fantasy", { sort: "price_asc", inStock: true })).toBe("category=Fantasy&sort=price_asc&inStock=1");
    });

    it("goes back to page 1 when anything but the page changes", () => {
        expect(change("category=Fantasy&page=4", { sort: "title" })).toBe("category=Fantasy&sort=title");
        expect(change("page=4", { q: "dracula" })).toBe("q=dracula");
    });

    it("keeps the page when the page itself changes, and drops page 1 from the address", () => {
        expect(change("category=Fantasy", { page: 3 })).toBe("category=Fantasy&page=3");
        expect(change("category=Fantasy&page=3", { page: 1 })).toBe("category=Fantasy");
    });

    it("drops a filter that is cleared", () => {
        expect(change("category=Fantasy&inStock=1", { category: "", inStock: false })).toBe("");
        expect(change("q=hobbit", { q: "" })).toBe("");
    });

    it("drops Best match when the search is cleared", () => {
        expect(change("q=hobbit&sort=relevance", { q: "" })).toBe("");
    });

    it("keeps the other filters when one changes", () => {
        expect(change("q=hobbit&category=Fantasy&sort=title&inStock=1", { category: "" })).toBe("q=hobbit&sort=title&inStock=1");
    });

    it("cleans a hand-edited address as it goes", () => {
        expect(change("category=Nonsense&page=abc&utm_source=x", { sort: "title" })).toBe("sort=title");
    });
});


describe("shopSearchPath", () => {
    it("sends a search to the shop with the text safely encoded", () => {
        expect(shopSearchPath("dracula")).toBe("/shop?q=dracula");
        expect(shopSearchPath("jane austen & co")).toBe("/shop?q=jane%20austen%20%26%20co");
    });

    it("goes to the plain shop for an empty search", () => {
        expect(shopSearchPath("")).toBe("/shop");
    });
});