import { describe, it, expect, vi } from "vitest";
import { createRequire } from "node:module";
import crypto from "node:crypto";

const require = createRequire(import.meta.url);
const { createRazorpay } = require("../src/services/razorpay");

const keys = { keyId: "rzp_test_abc", keySecret: "s3cret" };
const reply = (body, ok = true, status = 200) => vi.fn().mockResolvedValue({ ok, status, json: async () => body });
const sign = (orderId, paymentId, secret = keys.keySecret) => crypto.createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");

describe("createOrder", () => {
    it("asks Razorpay for an order in paise, signed in with the keys, and returns its id", async () => {
        const fetchImpl = reply({ id: "order_9A", amount: 49800, currency: "INR" });
        const razorpay = createRazorpay({ ...keys, fetchImpl });
        const order = await razorpay.createOrder({ amountPaise: 49800, receipt: "BS-1A2B3C4D" });

        expect(order).toEqual({ id: "order_9A", amountPaise: 49800, currency: "INR" });
        const [url, options] = fetchImpl.mock.calls[0];
        expect(url).toBe("https://api.razorpay.com/v1/orders");
        expect(options.method).toBe("POST");
        expect(options.headers.Authorization).toBe(`Basic ${Buffer.from("rzp_test_abc:s3cret").toString("base64")}`);
        expect(JSON.parse(options.body)).toEqual({ amount: 49800, currency: "INR", receipt: "BS-1A2B3C4D" });
    });

    it("says 502 PAYMENT_ERROR when Razorpay refuses, without passing its message on", async () => {
        const razorpay = createRazorpay({ ...keys, fetchImpl: reply({ error: { description: "secret detail" } }, false, 400) });
        await expect(razorpay.createOrder({ amountPaise: 49800, receipt: "r" })).rejects.toMatchObject({
            statusCode: 502,
            code: "PAYMENT_ERROR",
            details: { status: 400 },
        });
    });

    it("says 502 PAYMENT_ERROR when Razorpay cannot be reached, or answers with something odd", async () => {
        const down = createRazorpay({ ...keys, fetchImpl: vi.fn().mockRejectedValue(new Error("ECONNRESET")) });
        await expect(down.createOrder({ amountPaise: 49800, receipt: "r" })).rejects.toMatchObject({ statusCode: 502, code: "PAYMENT_ERROR" });
        const odd = createRazorpay({ ...keys, fetchImpl: vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => { throw new Error("not json"); } }) });
        await expect(odd.createOrder({ amountPaise: 49800, receipt: "r" })).rejects.toMatchObject({ statusCode: 502 });
    });

    it("refuses an amount that is not a whole number of at least 100 paise, before calling out", async () => {
        const fetchImpl = reply({});
        const razorpay = createRazorpay({ ...keys, fetchImpl });
        for (const amountPaise of [0, 99, 12.5, "49800", NaN]) {
            await expect(razorpay.createOrder({ amountPaise, receipt: "r" })).rejects.toThrow(TypeError);
        }
        expect(fetchImpl).not.toHaveBeenCalled();
    });

    it("answers 503 when the keys are missing, and never calls out", async () => {
        const fetchImpl = reply({});
        for (const config of [{}, { keyId: "rzp_test_abc" }, { keySecret: "s3cret" }]) {
            const razorpay = createRazorpay({ ...config, fetchImpl });
            expect(razorpay.configured).toBe(false);
            await expect(razorpay.createOrder({ amountPaise: 49800, receipt: "r" })).rejects.toMatchObject({ statusCode: 503, code: "PAYMENT_ERROR" });
        }
        expect(fetchImpl).not.toHaveBeenCalled();
    });
});

describe("verifySignature", () => {
    const razorpay = createRazorpay(keys);

    it("accepts the signature Razorpay makes for an order and a payment", () => {
        expect(razorpay.verifySignature({ orderId: "order_9A", paymentId: "pay_7Z", signature: sign("order_9A", "pay_7Z") })).toBe(true);
    });

    it("rejects a signature made with another key, for another payment, or changed", () => {
        const good = sign("order_9A", "pay_7Z");
        expect(razorpay.verifySignature({ orderId: "order_9A", paymentId: "pay_7Z", signature: sign("order_9A", "pay_7Z", "other") })).toBe(false);
        expect(razorpay.verifySignature({ orderId: "order_9A", paymentId: "pay_OTHER", signature: good })).toBe(false);
        expect(razorpay.verifySignature({ orderId: "order_9A", paymentId: "pay_7Z", signature: good.slice(0, -1) + (good.endsWith("0") ? "1" : "0") })).toBe(false);
    });

    it("rejects missing or odd values instead of throwing", () => {
        for (const signature of [undefined, null, "", "abc", 123, {}]) {
            expect(razorpay.verifySignature({ orderId: "order_9A", paymentId: "pay_7Z", signature })).toBe(false);
        }
        expect(razorpay.verifySignature({ orderId: undefined, paymentId: "pay_7Z", signature: "x" })).toBe(false);
    });

    it("answers 503 when the keys are missing", () => {
        expect(() => createRazorpay({}).verifySignature({ orderId: "a", paymentId: "b", signature: "c" })).toThrow(/not set up/);
    });
});