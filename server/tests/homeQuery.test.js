import { describe, it, expect } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { homeListQuerySchema } = require("../src/schemas/homeQuery");

const parse = (query) => homeListQuerySchema.safeParse(query);

describe("homeListQuerySchema", () => {
    it("accepts no query, and leaves the limit for the service to default", () => {
        const result = parse({});
        expect(result.success).toBe(true);
        expect(result.data.limit).toBeUndefined();
    });

    it("reads limit as a whole number from 1 to 24", () => {
        expect(parse({ limit: "1" }).data.limit).toBe(1);
        expect(parse({ limit: "24" }).data.limit).toBe(24);
        expect(parse({ limit: "8" }).data.limit).toBe(8);
    });

    it("treats an empty limit as not sent", () => {
        const result = parse({ limit: "" });
        expect(result.success).toBe(true);
        expect(result.data.limit).toBeUndefined();
    });

    it("rejects a limit that is out of range, fractional or not a number", () => {
        for (const bad of ["0", "-3", "25", "100", "2.5", "abc", "1e2"]) {
            expect(parse({ limit: bad }).success, bad).toBe(false);
        }
    });

    it("rejects keys it does not know, including operator-style ones", () => {
        expect(parse({ page: "2" }).success).toBe(false);
        expect(parse({ "limit[$gt]": "1" }).success).toBe(false);
        expect(parse({ limit: { $gt: 1 } }).success).toBe(false);
    });
});