// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import CategoryTiles from "./CategoryTiles";

const fetched = vi.hoisted(() => ({ calls: [], result: {} }));
vi.mock("@/hooks/useFetch", () => ({
    useFetch: (path, query) => {
        fetched.calls.push({ path, query });
        return fetched.result;
    },
}));

const CATEGORIES = [
    { category: "Fiction", count: 61 },
    { category: "Non-Fiction", count: 1 },
    { category: "Horror", count: 0 },
    { category: "History", count: 28 },
];
const show = () =>
    render(
        <MemoryRouter>
            <CategoryTiles />
        </MemoryRouter>,
    );

beforeEach(() => {
    fetched.calls = [];
    fetched.result = { data: { categories: CATEGORIES }, error: null };
});
afterEach(cleanup);

describe("CategoryTiles", () => {
    it("asks for the shop's categories", () => {
        show();
        expect(fetched.calls[0].path).toBe("/categories");
    });

    it("is Chapter 2 with the heading", () => {
        const { container } = show();
        expect(container.querySelector("section").id).toBe("categories");
        expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Browse categories");
        expect(screen.getByText("Chapter 2")).toBeTruthy();
    });

    it("has a tile for each category that has books, with the real count", () => {
        show();
        const tiles = screen.getAllByRole("link");
        expect(tiles.map((tile) => tile.querySelector("strong").textContent)).toEqual(["Fiction", "Non-Fiction", "History"]);
        expect(tiles[0].textContent).toContain("61 titles ↗");
        expect(tiles[1].textContent).toContain("1 title ↗");
    });

    it("never shows a category with no books", () => {
        show();
        expect(screen.queryByText("Horror")).toBeNull();
    });

    it("opens the shop on the category", () => {
        show();
        const hrefs = screen.getAllByRole("link").map((tile) => tile.getAttribute("href"));
        expect(hrefs).toEqual(["/shop?category=Fiction", "/shop?category=Non-Fiction", "/shop?category=History"]);
    });

    it("colours the tiles in turn", () => {
        show();
        const [first, second, third] = screen.getAllByRole("link");
        expect(first.style.background).toBe("rgb(255, 90, 54)");
        expect(first.style.color).toBe("rgb(11, 11, 11)");
        expect(second.style.background).toBe("rgb(11, 11, 11)");
        expect(second.style.color).toBe("rgb(250, 248, 245)");
        expect(third.style.background).toBe("rgb(255, 210, 196)");
    });

    it("hides its decorative shapes from screen readers", () => {
        const { container } = show();
        for (const svg of container.querySelectorAll("a svg")) expect(svg.getAttribute("aria-hidden")).toBe("true");
    });

    it("shows grey placeholders while loading, and nothing if there is nothing to show", () => {
        fetched.result = { data: null, error: null };
        const { container } = show();
        expect(container.querySelectorAll("[aria-hidden=true][class*=animate-pulse]")).toHaveLength(6);
        cleanup();
        fetched.result = { data: { categories: [{ category: "Fiction", count: 0 }] }, error: null };
        expect(show().container.firstChild).toBeNull();
        cleanup();
        fetched.result = { data: null, error: new Error("down") };
        expect(show().container.firstChild).toBeNull();
    });
});