import { describe, it, expect } from "vitest";
import { PALETTES, hashId, placeholderCover } from "./placeholderCover";

// 250 ids that look like MongoDB ObjectIds (24 hex characters): an 8-character time part that
// counts up, then 16 characters from a fixed pseudo-random sequence, so the test never changes.
let seed = 12345;
const nextHex = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return Math.floor((seed / 233280) * 0xffffffff).toString(16).padStart(8, "0");
};
const ids = Array.from({ length: 250 }, (_, i) => (0x65a1b2c3 + i).toString(16) + nextHex() + nextHex());

describe("PALETTES", () => {
    it("are the six cover palettes from the spec (paper, text, shape A, shape B)", () => {
        expect(PALETTES).toEqual([
            ["#ff5a36", "#0b0b0b", "#0b0b0b", "#ffd2c4"],
            ["#0b0b0b", "#faf8f5", "#ff5a36", "#faf8f5"],
            ["#faf8f5", "#0b0b0b", "#ff5a36", "#0b0b0b"],
            ["#ffd2c4", "#0b0b0b", "#ff5a36", "#0b0b0b"],
            ["#efe9df", "#0b0b0b", "#ff5a36", "#0b0b0b"],
            ["#1c1c1c", "#faf8f5", "#ff5a36", "#ffd2c4"],
        ]);
    });
});

describe("hashId", () => {
    it("gives the same number every time and a different one for a different id", () => {
        expect(hashId("abc")).toBe(hashId("abc"));
        expect(hashId("abc")).not.toBe(hashId("abd"));
    });

    it("is an unsigned 32-bit integer, and accepts a number id", () => {
        for (const id of [...ids, 0, 7, -5]) {
            const hash = hashId(id);
            expect(Number.isInteger(hash)).toBe(true);
            expect(hash).toBeGreaterThanOrEqual(0);
            expect(hash).toBeLessThan(2 ** 32);
        }
        expect(hashId(7)).toBe(hashId("7"));
    });

    it("matches the known FNV-1a values", () => {
        expect(hashId("")).toBe(0x811c9dc5);
        expect(hashId("a")).toBe(0xe40c292c);
        expect(hashId("foobar")).toBe(0xbf9cf968);
    });
});

describe("placeholderCover", () => {
    it("gives a book the same cover every time", () => {
        expect(placeholderCover(ids[0])).toEqual(placeholderCover(ids[0]));
    });

    it("takes paper and text from one of the six palettes", () => {
        for (const id of ids) {
            const { paper, text } = placeholderCover(id);
            expect(PALETTES.some((p) => p[0] === paper && p[1] === text)).toBe(true);
        }
    });

    it("draws shapes only in that palette's two shape colours", () => {
        for (const id of ids) {
            const { paper, text, shapes } = placeholderCover(id);
            const [, , a, b] = PALETTES.find((p) => p[0] === paper && p[1] === text);
            for (const { attrs } of shapes) {
                const colour = attrs.fill === "none" ? attrs.stroke : attrs.fill;
                expect([a, b]).toContain(colour);
            }
        }
    });

    it("uses all six palettes and all four compositions across a catalogue", () => {
        const palettes = new Set();
        const compositions = new Set();
        for (const id of ids) {
            const { paper, shapes } = placeholderCover(id);
            palettes.add(paper);
            // a composition is told apart by its shape tags and count
            compositions.add(shapes.map((s) => s.tag).join(","));
        }
        expect(palettes.size).toBe(6);
        expect([...compositions].sort()).toEqual(["circle,circle", "circle,rect", "path,path", "rect,rect,rect"]);
    });

    it("varies the composition independently of the palette", () => {
        const seen = new Map(); // paper colour -> set of compositions drawn on it
        for (const id of ids) {
            const { paper, shapes } = placeholderCover(id);
            if (!seen.has(paper)) seen.set(paper, new Set());
            seen.get(paper).add(shapes.map((s) => s.tag).join(","));
        }
        // if both came from the same number, a palette could only ever get two of the four
        for (const compositions of seen.values()) expect(compositions.size).toBeGreaterThanOrEqual(3);
    });

    it("draws the four compositions exactly as the spec's art() does", () => {
        const byTags = {};
        for (const id of ids) {
            const { paper, text, shapes } = placeholderCover(id);
            const [, , a, b] = PALETTES.find((p) => p[0] === paper && p[1] === text);
            byTags[shapes.map((s) => s.tag).join(",")] = { a, b, shapes };
        }
        const { a, b, shapes } = byTags["circle,rect"];
        expect(shapes).toEqual([
            { tag: "circle", attrs: { cx: 125, cy: 105, r: 66, fill: a } },
            { tag: "rect", attrs: { x: 0, y: 150, width: 200, height: 34, fill: b }, multiply: true },
        ]);
        const arches = byTags["path,path"];
        expect(arches.shapes.map((s) => s.attrs.d)).toEqual(["M10 190a90 90 0 0 1 180 0z", "M50 190a52 52 0 0 1 104 0z"]);
        const stripes = byTags["rect,rect,rect"];
        expect(stripes.shapes.map((s) => s.attrs.x)).toEqual([26, 74, 122]);
        expect(stripes.shapes.map((s) => s.attrs.fill)).toEqual([stripes.a, stripes.b, stripes.a]);
        const ring = byTags["circle,circle"];
        expect(ring.shapes[0].attrs).toEqual({ cx: 84, cy: 112, r: 56, fill: "none", stroke: ring.a, strokeWidth: 14 });
        expect(ring.shapes[1]).toEqual({ tag: "circle", attrs: { cx: 130, cy: 136, r: 44, fill: ring.b }, multiply: true });
    });
});