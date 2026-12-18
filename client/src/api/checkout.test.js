import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("./client", async () => {
    const actual = await vi.importActual("./client");
    return { ...actual, apiFetch: vi.fn() };
});
import { apiFetch } from "./client";
import { startCheckout, confirmPayment } from "./checkout";

const address = { name: "Asha Rao", phone: "9876543210", line1: "12 Library Lane", city: "Pune", state: "Maharashtra", pincode: "411001" };

beforeEach(() => {
    apiFetch.mockReset();
});

describe("checkout API", () => {
    it("starts checkout by sending the address, and resolves with what the payment window needs", async () => {
        const started = { orderNumber: "BS-1A2B3C4D", razorpayOrderId: "order_9A", amountPaise: 64900, currency: "INR", keyId: "rzp_test_abc" };
        apiFetch.mockResolvedValue(started);
        await expect(startCheckout(address)).resolves.toBe(started);
        expect(apiFetch).toHaveBeenCalledWith("/checkout", { method: "POST", body: address });
    });

    it("confirms a payment with the three values Razorpay returns, renamed for the server", async () => {
        apiFetch.mockResolvedValue({ order: { status: "paid" } });
        const response = { razorpay_order_id: "order_9A", razorpay_payment_id: "pay_7Z", razorpay_signature: "a".repeat(64), extra: "ignored" };
        await expect(confirmPayment(response)).resolves.toEqual({ order: { status: "paid" } });
        expect(apiFetch).toHaveBeenCalledWith("/checkout/verify", {
            method: "POST",
            body: { razorpayOrderId: "order_9A", razorpayPaymentId: "pay_7Z", razorpaySignature: "a".repeat(64) },
        });
    });

    it("lets the server's errors through", async () => {
        const error = new Error("The payment could not be verified");
        apiFetch.mockRejectedValue(error);
        await expect(confirmPayment({})).rejects.toBe(error);
        await expect(startCheckout(address)).rejects.toBe(error);
    });
});