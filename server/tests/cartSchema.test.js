import { describe, it, expect } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { cartAddSchema, cartSetQtySchema, cartItemParamsSchema } = require("../src/schemas/cart");
const { MAX_QTY_PER_LINE } = require("../src/constants");

const id = "65a1b2c3d4e5f60718293a4b";

describe("cartAddSchema", () => {
    it("takes a book id and a quantity", () => {
        expect(cartAddSchema.parse({ bookId: id, qty: 2 })).toEqual({ bookId: id, qty: 2 });
    });

    it("defaults the quantity to 1", () => {
        expect(cartAddSchema.parse({ bookId: id })).toEqual({ bookId: id, qty: 1 });
    });

    it("allows up to the per-line maximum and no more", () => {
        expect(cartAddSchema.safeParse({ bookId: id, qty: MAX_QTY_PER_LINE }).success).toBe(true);
        expect(cartAddSchema.safeParse({ bookId: id, qty: MAX_QTY_PER_LINE + 1 }).success).toBe(false);
    });

    it("rejects a quantity that is not a whole number of at least 1", () => {
        for (const qty of [0, -1, 1.5, "2", null, NaN]) {
            expect(cartAddSchema.safeParse({ bookId: id, qty }).success).toBe(false);
        }
    });

    it("rejects a missing or malformed book id, including operator objects", () => {
        for (const bookId of [undefined, "", "abc", "65a1b2c3d4e5f60718293a4", `${id}0`, { $ne: null }, 12]) {
            expect(cartAddSchema.safeParse({ bookId, qty: 1 }).success).toBe(false);
        }
    });

    it("rejects fields it does not know, so a price cannot be sent along", () => {
        expect(cartAddSchema.safeParse({ bookId: id, qty: 1, pricePaise: 1 }).success).toBe(false);
    });
});

describe("cartSetQtySchema", () => {
    it("takes a quantity from 1 to the maximum", () => {
        expect(cartSetQtySchema.parse({ qty: 3 })).toEqual({ qty: 3 });
        expect(cartSetQtySchema.safeParse({ qty: 0 }).success).toBe(false);
        expect(cartSetQtySchema.safeParse({ qty: MAX_QTY_PER_LINE + 1 }).success).toBe(false);
    });

    it("needs the quantity, and takes nothing else", () => {
        expect(cartSetQtySchema.safeParse({}).success).toBe(false);
        expect(cartSetQtySchema.safeParse({ qty: 1, bookId: id }).success).toBe(false);
    });
});

describe("cartItemParamsSchema", () => {
    it("accepts a 24-character hex book id", () => {
        expect(cartItemParamsSchema.parse({ bookId: id })).toEqual({ bookId: id });
        expect(cartItemParamsSchema.safeParse({ bookId: "not-an-id" }).success).toBe(false);
    });
});