import { describe, it, expect } from "vitest";
import { scrollProgress } from "./scrollProgress";

describe("scrollProgress", () => {
    it("is 0 at the top, 0.5 half way and 1 at the bottom", () => {
        expect(scrollProgress(0, 3000, 1000)).toBe(0);
        expect(scrollProgress(1000, 3000, 1000)).toBe(0.5);
        expect(scrollProgress(2000, 3000, 1000)).toBe(1);
    });

    it("stays between 0 and 1 when the browser overscrolls", () => {
        expect(scrollProgress(-80, 3000, 1000)).toBe(0);
        expect(scrollProgress(2400, 3000, 1000)).toBe(1);
    });

    it("is 0 when the page is not taller than the window", () => {
        expect(scrollProgress(0, 800, 1000)).toBe(0);
        expect(scrollProgress(0, 1000, 1000)).toBe(0);
    });
});