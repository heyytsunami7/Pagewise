import { describe, it, expect } from "vitest";
import { buildSpines, spineBackground } from "./spines.js";

// The prototype's own spine-shelf maths (Appendix D of the design spec), returning data instead of
// HTML. buildSpines must give exactly the same shelf.
function prototypeSpines(seed, count) {
    const C = ["#ff5a36", "#0b0b0b", "#ffd2c4", "#efe9df", "#2a2a2a", "#faf8f5", "#c93d1c", "#ffffff"];
    const D = ["#ff5a36", "#0b0b0b", "#2a2a2a", "#c93d1c"];
    let sd = seed;
    const r = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
    const out = [];
    for (let i = 0; i < count; i++) {
        const w = 20 + Math.floor(r() * 26);
        const ht = 84 + Math.floor(r() * 92);
        const c = C[Math.floor(r() * C.length)];
        const sc = D.includes(c) ? "rgba(255,255,255,.55)" : "rgba(11,11,11,.4)";
        const lean = r() < 0.07 ? { degrees: Number((6 + r() * 7).toFixed(1)) } : null;
        out.push({
            width: w,
            height: ht,
            color: c,
            background: `linear-gradient(transparent 10%,${sc} 10% 13%,transparent 13% 84%,${sc} 84% 87%,transparent 87%),${c}`,
            lean,
        });
    }
    return out;
}

describe("buildSpines", () => {
    it("gives exactly the prototype's shelf: seed 11, 72 spines", () => {
        expect(buildSpines()).toEqual(prototypeSpines(11, 72));
    });

    it("matches the prototype for other seeds and counts too", () => {
        expect(buildSpines({ seed: 3, count: 30 })).toEqual(prototypeSpines(3, 30));
        expect(buildSpines({ seed: 99, count: 5 })).toEqual(prototypeSpines(99, 5));
    });

    it("draws 72 spines by default, and as many as asked for", () => {
        expect(buildSpines()).toHaveLength(72);
        expect(buildSpines({ count: 10 })).toHaveLength(10);
        expect(buildSpines({ count: 0 })).toEqual([]);
    });

    it("is repeatable: the same seed gives the same shelf", () => {
        expect(buildSpines({ seed: 7 })).toEqual(buildSpines({ seed: 7 }));
    });

    it("gives a different shelf for a different seed", () => {
        expect(buildSpines({ seed: 1 })).not.toEqual(buildSpines({ seed: 2 }));
    });

    it("keeps every spine within the sizes the spec allows", () => {
        for (const { width, height } of buildSpines()) {
            expect(width).toBeGreaterThanOrEqual(20);
            expect(width).toBeLessThanOrEqual(45);
            expect(height).toBeGreaterThanOrEqual(84);
            expect(height).toBeLessThanOrEqual(175);
        }
    });

    it("only uses the eight spine colours", () => {
        const allowed = ["#ff5a36", "#0b0b0b", "#ffd2c4", "#efe9df", "#2a2a2a", "#faf8f5", "#c93d1c", "#ffffff"];
        expect(buildSpines().every((spine) => allowed.includes(spine.color))).toBe(true);
    });

    it("leans only a few spines, between 6 and 13 degrees", () => {
        const leaning = buildSpines().filter((spine) => spine.lean);
        expect(leaning.length).toBeGreaterThan(0);
        expect(leaning.length).toBeLessThan(15);
        for (const { lean } of leaning) {
            expect(lean.degrees).toBeGreaterThanOrEqual(6);
            expect(lean.degrees).toBeLessThanOrEqual(13);
        }
    });
});

describe("spineBackground", () => {
    it("uses light bands on dark spines", () => {
        for (const color of ["#ff5a36", "#0b0b0b", "#2a2a2a", "#c93d1c"]) {
            expect(spineBackground(color)).toContain("rgba(255,255,255,.55)");
        }
    });

    it("uses dark bands on light spines", () => {
        for (const color of ["#ffd2c4", "#efe9df", "#faf8f5", "#ffffff"]) {
            expect(spineBackground(color)).toContain("rgba(11,11,11,.4)");
        }
    });

    it("puts the bands at 10-13% and 84-87% of the spine, over the colour", () => {
        expect(spineBackground("#ffd2c4")).toBe(
            "linear-gradient(transparent 10%,rgba(11,11,11,.4) 10% 13%,transparent 13% 84%,rgba(11,11,11,.4) 84% 87%,transparent 87%),#ffd2c4",
        );
    });
});