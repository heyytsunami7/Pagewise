import { describe, it, expect } from "vitest";
import { buildTear, tearOpenness, TEAR_WIDTH, TEAR_HEIGHT } from "./tornEdge";

// The prototype's own tearBuild maths (Appendix D of the design spec), with the DOM parts removed.
// buildTear must give exactly these paths.
function prototypeTear(top, names, base) {
    const n = names.length;
    const H = 84;
    const B = 40;
    const dir = top ? 1 : -1;
    return names.map((nm, i) => {
        let seed = base + i * 17;
        const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
        const back = (n - 1 - i) * 11;
        const pts = [];
        let x = 0;
        for (; ;) {
            const xx = Math.min(x, 1200);
            pts.push([xx, B + Math.sin(xx / 130 + i * 2) * 7 + Math.sin(xx / 41) * 3 + rnd() * 11 + dir * back]);
            if (xx >= 1200) break;
            x += 2.5 + rnd() * 8;
        }
        const edge = (dy) =>
            pts.map(([px, py], k) => `${k ? "L" : "M"}${px.toFixed(1)} ${(py + dy).toFixed(1)}`).join(" ") +
            (top ? " L1200 0 L0 0Z" : ` L1200 ${H} L0 ${H}Z`);
        return {
            name: nm,
            move: +(dir * back * 0.9).toFixed(1),
            shadow: edge(dir * 3),
            rim: edge(dir * 2.5),
            sheet: edge(0),
        };
    });
}

// Every torn edge the design uses (spec section 4).
const DESIGN_TEARS = [
    { where: "hero bottom", side: "bottom", layers: ["peach", "apricot", "paper"], seed: 5 },
    { where: "trending top", side: "top", layers: ["butter", "paper"], seed: 41 },
    { where: "trending bottom", side: "bottom", layers: ["peach", "paper"], seed: 53 },
    { where: "new arrivals top", side: "top", layers: ["butter", "paper"], seed: 67 },
    { where: "new arrivals bottom", side: "bottom", layers: ["apricot", "paper"], seed: 79 },
    { where: "reviews top", side: "top", layers: ["butter", "paper"], seed: 101 },
    { where: "reviews bottom", side: "bottom", layers: ["apricot", "paper"], seed: 113 },
    { where: "footer top", side: "top", layers: ["acc", "butter", "paper"], seed: 91 },
];

describe("buildTear", () => {
    it.each(DESIGN_TEARS)("matches the prototype exactly: $where", ({ side, layers, seed }) => {
        const mine = buildTear({ layers, seed, side });
        const reference = prototypeTear(side === "top", layers, seed);

        expect(mine).toEqual(reference.map((layer) => ({ ...layer, move: layer.move || 0 })));
    });

    it("returns one sheet per layer, in the order given", () => {
        const tear = buildTear({ layers: ["peach", "apricot", "paper"], seed: 5, side: "bottom" });
        expect(tear.map((sheet) => sheet.name)).toEqual(["peach", "apricot", "paper"]);
    });

    it("is repeatable: the same input draws the same edge", () => {
        const input = { layers: ["butter", "paper"], seed: 41, side: "top" };
        expect(buildTear(input)).toEqual(buildTear(input));
    });

    it("draws a different edge for a different seed", () => {
        const a = buildTear({ layers: ["paper"], seed: 1, side: "top" });
        const b = buildTear({ layers: ["paper"], seed: 2, side: "top" });
        expect(a[0].sheet).not.toBe(b[0].sheet);
    });

    it("spans the full width, from x=0 to x=1200", () => {
        const [{ sheet }] = buildTear({ layers: ["paper"], seed: 5, side: "bottom" });
        expect(sheet.startsWith("M0.0 ")).toBe(true);
        expect(sheet).toContain(`L${TEAR_WIDTH}.0 `);
    });

    it("fills a top tear upwards and a bottom tear downwards", () => {
        const [top] = buildTear({ layers: ["paper"], seed: 5, side: "top" });
        const [bottom] = buildTear({ layers: ["paper"], seed: 5, side: "bottom" });
        expect(top.sheet.endsWith(" L1200 0 L0 0Z")).toBe(true);
        expect(bottom.sheet.endsWith(` L1200 ${TEAR_HEIGHT} L0 ${TEAR_HEIGHT}Z`)).toBe(true);
    });

    it("offsets the shadow and rim from the sheet, away from the section", () => {
        const [{ shadow, rim, sheet }] = buildTear({ layers: ["paper"], seed: 5, side: "top" });
        const y = (path) => Number(path.split(" ")[1]); // y of the first point
        expect(y(shadow) - y(sheet)).toBeCloseTo(3, 1);
        expect(y(rim) - y(sheet)).toBeCloseTo(2.5, 1);
    });

    it("slides the back sheets furthest when the tear opens, and the front sheet not at all", () => {
        const moves = buildTear({ layers: ["peach", "apricot", "paper"], seed: 5, side: "top" }).map((s) => s.move);
        expect(moves).toEqual([19.8, 9.9, 0]);

        const bottomMoves = buildTear({ layers: ["peach", "apricot", "paper"], seed: 5, side: "bottom" }).map((s) => s.move);
        expect(bottomMoves).toEqual([-19.8, -9.9, 0]);
        expect(Object.is(bottomMoves[2], 0)).toBe(true); // 0, not -0
    });
});

describe("tearOpenness", () => {
    it("is 0 while the tear is at the bottom of the window or below it", () => {
        expect(tearOpenness(800, 800)).toBe(0);
        expect(tearOpenness(1200, 800)).toBe(0);
    });

    it("is 1 once the tear reaches the top of the window or goes above it", () => {
        expect(tearOpenness(0, 800)).toBe(1);
        expect(tearOpenness(-300, 800)).toBe(1);
    });

    it("grows evenly as the tear scrolls up", () => {
        expect(tearOpenness(600, 800)).toBe(0.25);
        expect(tearOpenness(400, 800)).toBe(0.5);
        expect(tearOpenness(200, 800)).toBe(0.75);
    });

    it("rounds to three decimals, like the prototype", () => {
        expect(tearOpenness(100, 300)).toBe(0.667);
    });
});