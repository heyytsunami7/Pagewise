import { describe, it, expect } from "vitest";
import { pageItems } from "./pageItems";

describe("pageItems", () => {
    it("shows every page when there are only a few", () => {
        expect(pageItems(1, 1)).toEqual([1]);
        expect(pageItems(1, 2)).toEqual([1, 2]);
        expect(pageItems(2, 3)).toEqual([1, 2, 3]);
    });

    it("shows a gap after the first pages when the current page is near the start", () => {
        expect(pageItems(1, 20)).toEqual([1, 2, "gap", 20]);
        expect(pageItems(2, 20)).toEqual([1, 2, 3, "gap", 20]);
    });

    it("shows a gap before the last pages when the current page is near the end", () => {
        expect(pageItems(20, 20)).toEqual([1, "gap", 19, 20]);
        expect(pageItems(19, 20)).toEqual([1, "gap", 18, 19, 20]);
    });

    it("shows a gap on both sides when the current page is in the middle", () => {
        expect(pageItems(10, 20)).toEqual([1, "gap", 9, 10, 11, "gap", 20]);
    });

    it("shows the hidden page instead of a gap that would hide only one page", () => {
        expect(pageItems(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
        expect(pageItems(4, 20)).toEqual([1, 2, 3, 4, 5, "gap", 20]);
        expect(pageItems(5, 20)).toEqual([1, "gap", 4, 5, 6, "gap", 20]);
    });

    it("can show more neighbours", () => {
        expect(pageItems(10, 20, 2)).toEqual([1, "gap", 8, 9, 10, 11, 12, "gap", 20]);
    });

    it("always includes the current page, the first page and the last page", () => {
        for (let page = 1; page <= 30; page++) {
            const items = pageItems(page, 30);
            expect(items).toContain(page);
            expect(items[0]).toBe(1);
            expect(items[items.length - 1]).toBe(30);
        }
    });

    it("never puts two gaps next to each other or repeats a page", () => {
        for (let page = 1; page <= 30; page++) {
            const items = pageItems(page, 30);
            const numbers = items.filter((item) => item !== "gap");
            expect(new Set(numbers).size).toBe(numbers.length);
            expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
            expect(items.join(",")).not.toContain("gap,gap");
        }
    });
});