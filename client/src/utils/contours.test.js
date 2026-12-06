import { describe, it, expect } from "vitest";
import { buildContours, HERO_CONTOURS, FOOTER_CONTOURS } from "./contours";

// The prototype's own `contours` maths (Appendix D of the design spec), returning the path strings
// instead of writing them into an SVG. buildContours must give exactly these paths.
function prototypeContours(seed, centers) {
    let sd = seed;
    const r = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
    const paths = [];
    centers.forEach(([cx, cy, n]) => {
        const ph = [r() * 6, r() * 6, r() * 6];
        for (let k = 1; k <= n; k++) {
            const R = k * 42;
            const pts = [];
            for (let i = 0; i <= 72; i++) {
                const t = (i / 72) * Math.PI * 2;
                const w = 1 + 0.16 * Math.sin(3 * t + ph[0]) + 0.1 * Math.sin(5 * t + ph[1] + k * 0.25) + 0.06 * Math.sin(7 * t + ph[2]);
                pts.push(`${(cx + Math.cos(t) * R * w * 1.35).toFixed(1)} ${(cy + Math.sin(t) * R * w).toFixed(1)}`);
            }
            paths.push(`M${pts.join("L")}Z`);
        }
    });
    return paths;
}

// The login page prototype draws its own set (seed 71), so check a third arrangement too.
const LOGIN_CONTOURS = {
    seed: 71,
    centers: [
        [1300, 140, 12],
        [120, 760, 10],
        [700, 980, 8],
    ],
};

describe("buildContours", () => {
    it.each([
        ["hero", HERO_CONTOURS],
        ["footer", FOOTER_CONTOURS],
        ["login page", LOGIN_CONTOURS],
    ])("matches the prototype exactly: %s", (_name, { seed, centers }) => {
        expect(buildContours({ seed, centers })).toEqual(prototypeContours(seed, centers));
    });

    it("draws one path per ring: 29 for the hero and 43 for the footer", () => {
        expect(buildContours(HERO_CONTOURS)).toHaveLength(12 + 10 + 7);
        expect(buildContours(FOOTER_CONTOURS)).toHaveLength(10 + 11 + 8 + 7 + 7);
    });

    it("draws each ring as one closed loop of 73 points", () => {
        const [ring] = buildContours({ seed: 1, centers: [[100, 100, 1]] });
        expect(ring.startsWith("M")).toBe(true);
        expect(ring.endsWith("Z")).toBe(true);
        expect(ring.split("L")).toHaveLength(73);
    });

    it("is repeatable: the same input draws the same rings", () => {
        expect(buildContours(HERO_CONTOURS)).toEqual(buildContours(HERO_CONTOURS));
    });

    it("draws different rings for a different seed", () => {
        const centers = [[500, 400, 3]];
        expect(buildContours({ seed: 1, centers })).not.toEqual(buildContours({ seed: 2, centers }));
    });

    it("draws nothing when there are no centres or no rings", () => {
        expect(buildContours({ seed: 1, centers: [] })).toEqual([]);
        expect(buildContours({ seed: 1, centers: [[0, 0, 0]] })).toEqual([]);
    });

    it("grows each ring outwards from its centre", () => {
        const rings = buildContours({ seed: 5, centers: [[600, 400, 4]] });
        const width = (path) => {
            const xs = path.slice(1, -1).split("L").map((p) => Number(p.split(" ")[0]));
            return Math.max(...xs) - Math.min(...xs);
        };
        const widths = rings.map(width);
        expect([...widths].sort((a, b) => a - b)).toEqual(widths);
    });

    it("describes where the design uses contours", () => {
        expect(HERO_CONTOURS).toMatchObject({ seed: 53, width: 1440, height: 900 });
        expect(FOOTER_CONTOURS).toMatchObject({ seed: 29, width: 1440, height: 760 });
    });
});