import { describe, it, expect } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { computeTotals } = require("../src/services/cartTotals");
const { SHIPPING_FLAT_PAISE, FREE_SHIPPING_THRESHOLD_PAISE } = require("../src/constants");

describe("computeTotals", () => {
    it("adds price times quantity over every line", () => {
        const totals = computeTotals([
            { pricePaise: 29900, qty: 2 },
            { pricePaise: 15000, qty: 1 },
        ]);
        expect(totals.subtotalPaise).toBe(74800);
        expect(totals.itemCount).toBe(3);
    });

    it("adds the flat shipping fee below the free-shipping threshold", () => {
        const totals = computeTotals([{ pricePaise: 50000, qty: 1 }]);
        expect(totals.shippingPaise).toBe(SHIPPING_FLAT_PAISE);
        expect(totals.totalPaise).toBe(50000 + SHIPPING_FLAT_PAISE);
    });

    it("says how much more makes shipping free", () => {
        const totals = computeTotals([{ pricePaise: 50000, qty: 1 }]);
        expect(totals.freeShippingRemainingPaise).toBe(FREE_SHIPPING_THRESHOLD_PAISE - 50000);
    });

    it("charges no shipping from exactly the threshold up", () => {
        const at = computeTotals([{ pricePaise: FREE_SHIPPING_THRESHOLD_PAISE, qty: 1 }]);
        expect(at.shippingPaise).toBe(0);
        expect(at.totalPaise).toBe(FREE_SHIPPING_THRESHOLD_PAISE);
        expect(at.freeShippingRemainingPaise).toBe(0);

        const over = computeTotals([{ pricePaise: FREE_SHIPPING_THRESHOLD_PAISE + 100, qty: 1 }]);
        expect(over.shippingPaise).toBe(0);
        expect(over.freeShippingRemainingPaise).toBe(0);
    });

    it("still charges shipping one paise below the threshold", () => {
        const totals = computeTotals([{ pricePaise: FREE_SHIPPING_THRESHOLD_PAISE - 1, qty: 1 }]);
        expect(totals.shippingPaise).toBe(SHIPPING_FLAT_PAISE);
        expect(totals.freeShippingRemainingPaise).toBe(1);
    });

    it("counts quantity toward the threshold", () => {
        expect(computeTotals([{ pricePaise: 50000, qty: 2 }]).shippingPaise).toBe(0);
    });

    it("charges nothing at all for an empty cart", () => {
        expect(computeTotals([])).toEqual({
            itemCount: 0,
            subtotalPaise: 0,
            shippingPaise: 0,
            totalPaise: 0,
            freeShippingRemainingPaise: 0,
        });
    });

    it("stays exact in whole paise", () => {
        const totals = computeTotals([{ pricePaise: 1999, qty: 3 }]);
        expect(totals.subtotalPaise).toBe(5997);
        expect(Number.isInteger(totals.totalPaise)).toBe(true);
    });

    it("refuses lines that are not whole numbers or are out of range", () => {
        for (const bad of [
            { pricePaise: 10.5, qty: 1 },
            { pricePaise: -1, qty: 1 },
            { pricePaise: "100", qty: 1 },
            { pricePaise: 100, qty: 0 },
            { pricePaise: 100, qty: 1.5 },
            { pricePaise: 100, qty: -2 },
            { pricePaise: 100 },
        ]) {
            expect(() => computeTotals([bad])).toThrow(TypeError);
        }
    });
});