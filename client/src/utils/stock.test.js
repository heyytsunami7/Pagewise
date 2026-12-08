import { describe, it, expect } from "vitest";
import { stockStatus, LOW_STOCK } from "./stock";

describe("stockStatus", () => {
    it("is sold out at zero", () => {
        expect(stockStatus(0)).toEqual({ key: "out", label: "Sold out" });
    });

    it("treats a missing, negative or invalid stock as sold out", () => {
        for (const bad of [undefined, null, NaN, -1, "abc"]) {
            expect(stockStatus(bad).key).toBe("out");
        }
    });

    it("says how many are left when only a few remain", () => {
        expect(stockStatus(1)).toEqual({ key: "low", label: "Only 1 left" });
        expect(stockStatus(LOW_STOCK)).toEqual({ key: "low", label: `Only ${LOW_STOCK} left` });
    });

    it("is simply in stock above the low threshold", () => {
        expect(stockStatus(LOW_STOCK + 1)).toEqual({ key: "in", label: "In stock" });
        expect(stockStatus(250)).toEqual({ key: "in", label: "In stock" });
    });
});