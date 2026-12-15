import { describe, it, expect } from "vitest";
import { readAdminParams, adminApiQuery, withAdminParams, ADMIN_PAGE_SIZE } from "./adminBooksQuery";

const read = (query) => readAdminParams(new URLSearchParams(query));
const change = (query, changes) => withAdminParams(new URLSearchParams(query), changes).toString();

describe("readAdminParams", () => {
    it("has the server's defaults for a bare /admin/books: active books, newest first", () => {
        expect(read("")).toEqual({ page: 1, q: "", status: "active", category: "", sort: "newest" });
    });

    it("reads every filter from the address", () => {
        expect(read("q=hobbit&status=archived&category=Fantasy&sort=stock_asc&page=3")).toEqual({
            page: 3,
            q: "hobbit",
            status: "archived",
            category: "Fantasy",
            sort: "stock_asc",
        });
    });

    it("ignores a page that is not a whole number from 1 to 1000", () => {
        for (const bad of ["0", "-1", "2.5", "abc", "1001", ""]) expect(read(`page=${bad}`).page).toBe(1);
    });

    it("ignores a status, category or sort the admin list does not have", () => {
        expect(read("status=deleted").status).toBe("active");
        expect(read("category=Nonsense").category).toBe("");
        expect(read("category[$ne]=x").category).toBe("");
        expect(read("sort=relevance").sort).toBe("newest"); // the public list's sort, not an admin one
    });

    it("trims the search and keeps it to 100 characters", () => {
        expect(read("q=%20%20tolkien%20").q).toBe("tolkien");
        expect(read(`q=${"a".repeat(150)}`).q).toHaveLength(100);
    });
});

describe("adminApiQuery", () => {
    it("asks for one page of 20 with the state's filters", () => {
        expect(ADMIN_PAGE_SIZE).toBe(20);
        expect(adminApiQuery(read("status=all&page=2&q=dune"))).toEqual({
            page: 2,
            limit: 20,
            q: "dune",
            status: "all",
            category: "",
            sort: "newest",
        });
    });
});

describe("withAdminParams", () => {
    it("adds a filter to the address and drops the defaults", () => {
        expect(change("", { status: "archived" })).toBe("status=archived");
        expect(change("status=archived", { status: "active" })).toBe("");
        expect(change("", { sort: "newest" })).toBe("");
        expect(change("", { sort: "title", category: "Horror" })).toBe("category=Horror&sort=title");
    });

    it("goes back to page 1 when anything but the page changes", () => {
        expect(change("status=all&page=4", { category: "Fantasy" })).toBe("status=all&category=Fantasy");
    });

    it("keeps the page when the page itself changes, and drops page 1", () => {
        expect(change("status=all", { page: 3 })).toBe("status=all&page=3");
        expect(change("status=all&page=3", { page: 1 })).toBe("status=all");
    });

    it("clears a search", () => {
        expect(change("q=dune&status=all", { q: "" })).toBe("status=all");
    });

    it("cleans a hand-edited address as it goes", () => {
        expect(change("status=nope&page=abc&utm=x", { sort: "title" })).toBe("sort=title");
    });
});