import { describe, it, expect } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { adminOrderListQuerySchema, adminOrderStatusSchema } = require("../src/schemas/adminOrders");

describe("adminOrderListQuerySchema", () => {
    it("defaults to every paid order, the first 20", () => {
        expect(adminOrderListQuerySchema.parse({})).toEqual({ page: 1, limit: 20, status: "all" });
    });

    it("reads the filters from text, and treats empty values as absent", () => {
        expect(adminOrderListQuerySchema.parse({ page: "2", limit: "50", status: "shipped" })).toEqual({ page: 2, limit: 50, status: "shipped" });
        expect(adminOrderListQuerySchema.parse({ page: "", limit: "", status: "" })).toEqual({ page: 1, limit: 20, status: "all" });
    });

    it("rejects an unknown status, out-of-range numbers, unknown keys and operators", () => {
        for (const query of [{ status: "pending_payment" }, { status: "cancelled" }, { status: "nope" }, { page: "0" }, { limit: "101" }, { q: "x" }, { status: { $ne: "" } }]) {
            expect(adminOrderListQuerySchema.safeParse(query).success).toBe(false);
        }
    });
});

describe("adminOrderStatusSchema", () => {
    it("accepts shipped and delivered only", () => {
        expect(adminOrderStatusSchema.safeParse({ status: "shipped" }).success).toBe(true);
        expect(adminOrderStatusSchema.safeParse({ status: "delivered" }).success).toBe(true);
        for (const body of [{}, { status: "paid" }, { status: "cancelled" }, { status: "shipped", totals: {} }, { status: ["shipped"] }]) {
            expect(adminOrderStatusSchema.safeParse(body).success).toBe(false);
        }
    });
});