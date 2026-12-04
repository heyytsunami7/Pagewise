import { describe, it, expect } from "vitest";
import { seededRandom } from "./seededRandom";

const take = (random, count) => Array.from({ length: count }, random);

describe("seededRandom", () => {
    it("gives the same numbers as the prototype for the same seed", () => {
        // Reference values computed with the prototype's own formula, for the seeds it uses.
        expect(take(seededRandom(5), 4)).toEqual([
            0.4106738683127572, 0.8889703360768175, 0.5244170096021948, 0.8139274691358025,
        ]);
        expect(take(seededRandom(11), 4)).toEqual([
            0.6498971193415638, 0.9044281550068587, 0.297590877914952, 0.10407664609053498,
        ]);
        expect(take(seededRandom(71), 2)).toEqual([0.04212962962962963, 0.05900634430727023]);
    });

    it("repeats exactly for the same seed", () => {
        expect(take(seededRandom(42), 50)).toEqual(take(seededRandom(42), 50));
    });

    it("gives different numbers for different seeds", () => {
        expect(take(seededRandom(1), 5)).not.toEqual(take(seededRandom(2), 5));
    });

    it("works with seed 0", () => {
        expect(take(seededRandom(0), 2)).toEqual([0.21132115912208504, 0.7094221536351166]);
    });

    it("keeps separate generators independent", () => {
        const a = seededRandom(7);
        const b = seededRandom(7);
        a();
        a();
        // b has not been used, so it still starts from the beginning
        expect(b()).toBe(take(seededRandom(7), 1)[0]);
    });

    it("stays in the range 0 up to (not including) 1 and spreads out evenly", () => {
        const values = take(seededRandom(123), 5000);
        expect(values.every((v) => v >= 0 && v < 1)).toBe(true);
        const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
        expect(mean).toBeGreaterThan(0.45);
        expect(mean).toBeLessThan(0.55);
    });
});