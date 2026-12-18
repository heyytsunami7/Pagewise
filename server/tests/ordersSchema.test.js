import { describe, it, expect } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { orderListQuerySchema, orderParamsSchema } = require("../src/schemas/orders");

describe("orderListQuerySchema", () => {
    it("defaults to the first page of 10", () => {
        expect(orderListQuerySchema.parse({})).toEqual({ page: 1, limit: 10 });
    });

    it("reads page and limit from text, and treats empty values as absent", () => {
        expect(orderListQuerySchema.parse({ page: "3", limit: "25" })).toEqual({ page: 3, limit: 25 });
        expect(orderListQuerySchema.parse({ page: "", limit: "" })).toEqual({ page: 1, limit: 10 });
    });

    it("rejects out-of-range numbers, unknown keys and operators", () => {
        for (const query of [{ page: "0" }, { page: "1001" }, { page: "1.5" }, { limit: "0" }, { limit: "51" }, { page: "abc" }, { status: "paid" }, { page: { $gt: "" } }]) {
            expect(orderListQuerySchema.safeParse(query).success).toBe(false);
        }
    });
});

describe("orderParamsSchema", () => {
    it("takes an order number as printed on the receipt, in either case", () => {
        expect(orderParamsSchema.parse({ orderNumber: "BS-1A2B3C4D" })).toEqual({ orderNumber: "BS-1A2B3C4D" });
        expect(orderParamsSchema.safeParse({ orderNumber: "bs-1a2b3c4d" }).success).toBe(true);
    });

    it("rejects anything else", () => {
        for (const orderNumber of ["", "1A2B3C4D", "BS-1A2B3C4", "BS-1A2B3C4DE", "BS-GGGGGGGG", { $ne: "" }]) {
            expect(orderParamsSchema.safeParse({ orderNumber }).success).toBe(false);
        }
    });
});