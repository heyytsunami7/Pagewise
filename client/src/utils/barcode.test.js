import { describe, it, expect } from "vitest";
import { barcodeBars, cartCode } from "./barcode";

// The prototype's own function, copied, to compare against.
function prototypeBarcode(code) {
    let x = 0;
    const r = [];
    [...(code + "7")].forEach((ch) => {
        const n = +ch || 0;
        for (let k = 0; k < 4; k++) {
            const w = ((n + k * 3) % 3) + 1;
            if (k % 2 === 0) r.push({ x, w });
            x += w + 1;
        }
        x += 2;
    });
    return { width: x, bars: r };
}

describe("barcodeBars", () => {
    it("draws exactly what the prototype draws", () => {
        for (const code of ["20261017", "00000000", "98765432"]) expect(barcodeBars(code)).toEqual(prototypeBarcode(code));
    });

    it("draws two bars per digit, and one more digit (the 7) at the end", () => {
        expect(barcodeBars("20261017").bars).toHaveLength(18);
    });

    it("never overlaps: each bar starts after the one before it ends", () => {
        const { bars, width } = barcodeBars("13572468");
        bars.slice(1).forEach((bar, i) => expect(bar.x).toBeGreaterThan(bars[i].x + bars[i].w - 1));
        const last = bars.at(-1);
        expect(last.x + last.w).toBeLessThanOrEqual(width);
    });
});

describe("cartCode", () => {
    const items = [
        { bookId: "64b7f0a1c2d3e4f5a6b7c8d1", qty: 2 },
        { bookId: "64b7f0a1c2d3e4f5a6b7c8d2", qty: 1 },
    ];

    it("is 8 digits", () => {
        expect(cartCode(items)).toMatch(/^\d{8}$/);
        expect(cartCode([])).toBe("00000017");
    });

    it("is the same for the same cart, and different when a quantity changes", () => {
        expect(cartCode(items)).toBe(cartCode(items.map((item) => ({ ...item }))));
        expect(cartCode([{ ...items[0], qty: 3 }, items[1]])).not.toBe(cartCode(items));
    });

    it("follows the prototype's formula, using the last 6 hex digits of each id", () => {
        const id = (n) => `64b7f0a1c2d3e4f5a6${n.toString(16).padStart(6, "0")}`;
        const cart = [
            { bookId: id(100), qty: 2 },
            { bookId: id(5), qty: 1 },
        ];
        const hash = cart.reduce((a, i) => (a * 31 + parseInt(i.bookId.slice(-6), 16) * 7 + i.qty) % 100000000, 17);
        expect(cartCode(cart)).toBe(String(hash).padStart(8, "0"));
    });
});