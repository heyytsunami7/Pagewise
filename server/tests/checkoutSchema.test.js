import { describe, it, expect } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { shippingAddressSchema } = require("../src/schemas/checkout");

const address = {
    name: "Asha Rao",
    phone: "9876543210",
    line1: "12 Library Lane",
    city: "Pune",
    state: "Maharashtra",
    pincode: "411001",
};
const messageFor = (over, field) => {
    const result = shippingAddressSchema.safeParse({ ...address, ...over });
    return result.success ? null : result.error.issues.find((issue) => issue.path[0] === field)?.message;
};

describe("shippingAddressSchema", () => {
    it("accepts a complete address, with or without a second line", () => {
        expect(shippingAddressSchema.parse(address)).toEqual(address);
        expect(shippingAddressSchema.parse({ ...address, line2: "Near the park" }).line2).toBe("Near the park");
    });

    it("lets the second line be left empty", () => {
        expect(shippingAddressSchema.parse({ ...address, line2: "  " }).line2).toBe("");
    });

    it("trims the text fields", () => {
        const parsed = shippingAddressSchema.parse({ ...address, name: "  Asha Rao ", city: " Pune  " });
        expect(parsed.name).toBe("Asha Rao");
        expect(parsed.city).toBe("Pune");
    });

    it("keeps just the 10 digits of a phone number, however it was typed", () => {
        for (const typed of ["9876543210", "+91 98765 43210", "91-9876543210", "098765 43210", " 9876543210 "]) {
            expect(shippingAddressSchema.parse({ ...address, phone: typed }).phone).toBe("9876543210");
        }
    });

    it("rejects a phone number that is not an Indian mobile number", () => {
        for (const phone of ["5876543210", "987654321", "98765432101", "abcdefghij", "", 9876543210]) {
            expect(messageFor({ phone }, "phone")).toBeTruthy();
        }
        expect(messageFor({ phone: "12345" }, "phone")).toBe("Enter a 10-digit Indian mobile number");
    });

    it("needs a 6-digit PIN code that does not start with 0", () => {
        for (const pincode of ["011001", "41100", "4110011", "41100a", ""]) {
            expect(messageFor({ pincode }, "pincode")).toBe("Enter a 6-digit PIN code");
        }
    });

    it("says which field is missing", () => {
        const result = shippingAddressSchema.safeParse({});
        expect(result.success).toBe(false);
        const fields = result.error.issues.map((issue) => issue.path[0]);
        expect(fields).toEqual(expect.arrayContaining(["name", "phone", "line1", "city", "state", "pincode"]));
        expect(fields).not.toContain("line2");
    });

    it("rejects short and over-long text", () => {
        expect(messageFor({ name: "A" }, "name")).toBe("Name must be at least 2 characters");
        expect(messageFor({ line1: "x".repeat(121) }, "line1")).toBe("Address must be at most 120 characters");
        expect(messageFor({ line2: "x".repeat(121) }, "line2")).toBe("Address line 2 must be at most 120 characters");
    });

    it("rejects fields it does not know, and operator objects", () => {
        expect(shippingAddressSchema.safeParse({ ...address, country: "IN" }).success).toBe(false);
        expect(shippingAddressSchema.safeParse({ ...address, city: { $ne: "" } }).success).toBe(false);
    });
});

describe("paymentConfirmSchema", () => {
    const { paymentConfirmSchema } = require("../src/schemas/checkout");
    const confirm = { razorpayOrderId: "order_9A", razorpayPaymentId: "pay_7Z", razorpaySignature: "a".repeat(64) };

    it("accepts what the Razorpay payment window returns", () => {
        expect(paymentConfirmSchema.parse(confirm)).toEqual(confirm);
    });

    it("rejects missing, odd or extra values, and operator objects", () => {
        for (const over of [{ razorpayOrderId: "" }, { razorpayOrderId: "order 9A" }, { razorpayPaymentId: "x".repeat(41) }, { razorpaySignature: "abc" }, { razorpaySignature: "g".repeat(64) }, { razorpayOrderId: { $ne: "" } }, { extra: 1 }]) {
            expect(paymentConfirmSchema.safeParse({ ...confirm, ...over }).success).toBe(false);
        }
        expect(paymentConfirmSchema.safeParse({}).success).toBe(false);
    });
});