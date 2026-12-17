import { describe, it, expect } from "vitest";
import { tornClip, ZIGZAG_CLIP } from "./tornClip";

// The prototype's own functions, copied, with the element swapped for a plain object.
function prototypeTornClip(side, seed, amp = 6, n = 26) {
    const el = { style: {} };
    const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280,
        pts = [];
    for (let i = 0; i <= n; i++) {
        const p = ((i / n) * 100).toFixed(2),
            d = (1 + r() * amp).toFixed(1);
        pts.push(side === "bottom" ? `${p}% calc(100% - ${d}px)` : `${d}px ${p}%`);
    }
    el.style.clipPath = side === "bottom" ? `polygon(0 0,100% 0,${pts.reverse().join(",")})` : `polygon(100% 0,100% 100%,${pts.reverse().join(",")})`;
    return el.style.clipPath;
}
function prototypeZig() {
    const N = 26,
        p = [];
    for (let i = N; i >= 0; i--) p.push(`${((i / N) * 100).toFixed(2)}% ${i % 2 ? "100%" : "calc(100% - 9px)"}`);
    return `polygon(0 0,100% 0,${p.join(",")})`;
}

describe("tornClip", () => {
    it("matches the prototype for the cart drawer's left edge (seed 23, amp 9, 44 steps)", () => {
        expect(tornClip({ side: "left", seed: 23, amp: 9, n: 44 })).toBe(prototypeTornClip("left", 23, 9, 44));
    });

    it("matches the prototype for bottom edges and the default size", () => {
        expect(tornClip({ side: "bottom", seed: 5, amp: 8 })).toBe(prototypeTornClip("bottom", 5, 8));
        expect(tornClip({ side: "bottom", seed: 19, amp: 8, n: 30 })).toBe(prototypeTornClip("bottom", 19, 8, 30));
    });

    it("has n+1 points along the edge, each pushed in between 1px and 1+amp px", () => {
        const clip = tornClip({ side: "left", seed: 23, amp: 9, n: 44 });
        const insets = [...clip.matchAll(/([\d.]+)px [\d.]+%/g)].map((m) => Number(m[1]));
        expect(insets).toHaveLength(45);
        for (const inset of insets) {
            expect(inset).toBeGreaterThanOrEqual(1);
            expect(inset).toBeLessThanOrEqual(10);
        }
    });

    it("always gives the same edge for the same seed, and another for another seed", () => {
        const a = tornClip({ side: "left", seed: 23, amp: 9, n: 44 });
        expect(tornClip({ side: "left", seed: 23, amp: 9, n: 44 })).toBe(a);
        expect(tornClip({ side: "left", seed: 24, amp: 9, n: 44 })).not.toBe(a);
    });
});

describe("ZIGZAG_CLIP", () => {
    it("matches the prototype's receipt edge: 26 teeth, 9px deep", () => {
        expect(ZIGZAG_CLIP).toBe(prototypeZig());
        expect(ZIGZAG_CLIP.match(/calc\(100% - 9px\)/g)).toHaveLength(14);
    });
});