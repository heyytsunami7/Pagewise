import { describe, it, expect } from "vitest";
import { cn } from "./utils";

describe("cn", () => {
    it("joins class names and skips empty values", () => {
        expect(cn("a", false && "b", null, undefined, "", "c")).toBe("a c");
        expect(cn(["a", { b: true, c: false }])).toBe("a b");
    });

    it("lets the last conflicting class win", () => {
        expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4");
        expect(cn("text-ink", "text-hot")).toBe("text-hot");
    });

    it("keeps a text size and a text colour together", () => {
        expect(cn("text-sm", "text-hot")).toBe("text-sm text-hot");
    });

    it("knows our own utilities: rounded-pill replaces rounded-md", () => {
        expect(cn("rounded-md", "rounded-pill")).toBe("rounded-pill");
    });

    it("knows our hard shadows replace each other and the standard ones", () => {
        expect(cn("shadow-hard", "shadow-hard-sm")).toBe("shadow-hard-sm");
        expect(cn("shadow-hard", "shadow-none")).toBe("shadow-none");
        expect(cn("shadow-lg", "shadow-hard")).toBe("shadow-hard");
    });

    it("knows our fonts replace the standard ones", () => {
        expect(cn("font-sans", "font-display")).toBe("font-display");
        expect(cn("font-display", "font-mono")).toBe("font-mono");
    });

    it("keeps the 2.5px border width and an ink border colour together", () => {
        expect(cn("border-2.5 border-ink", "border-hot")).toBe("border-2.5 border-hot");
        expect(cn("border-2", "border-2.5")).toBe("border-2.5");
    });
});