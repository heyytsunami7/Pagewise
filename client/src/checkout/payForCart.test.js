import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/api/checkout", () => ({ startCheckout: vi.fn(), confirmPayment: vi.fn() }));
vi.mock("@/utils/loadRazorpay", () => ({ loadRazorpay: vi.fn() }));
import { confirmPayment, startCheckout } from "@/api/checkout";
import { loadRazorpay } from "@/utils/loadRazorpay";
import { payForCart } from "./payForCart";

const address = { name: "Asha Rao", phone: "9876543210", line1: "12 Library Lane", city: "Pune", state: "Maharashtra", pincode: "411001" };
const started = { orderNumber: "BS-1A2B3C4D", razorpayOrderId: "order_9A", amountPaise: 64900, currency: "INR", keyId: "rzp_test_abc" };
const response = { razorpay_order_id: "order_9A", razorpay_payment_id: "pay_7Z", razorpay_signature: "a".repeat(64) };
const paidOrder = { orderNumber: "BS-1A2B3C4D", status: "paid" };

let options;
let open;
beforeEach(() => {
    startCheckout.mockReset().mockResolvedValue(started);
    confirmPayment.mockReset().mockResolvedValue({ order: paidOrder });
    open = vi.fn();
    options = undefined;
    // a stand-in for Razorpay's window: remembers what it was given
    loadRazorpay.mockReset().mockResolvedValue(
        function Razorpay(given) {
            options = given;
            this.open = open;
        },
    );
});

// let the flow reach the point where the window is open
const opened = () => vi.waitFor(() => expect(open).toHaveBeenCalled());

describe.skip("payForCart", () => {
    it("starts the order from the address and opens the payment window with what the server said", async () => {
        const result = payForCart(address);
        await opened();
        expect(startCheckout).toHaveBeenCalledWith(address);
        expect(options).toMatchObject({
            key: "rzp_test_abc",
            order_id: "order_9A",
            amount: 64900,
            currency: "INR",
            name: "Pagewise",
            description: "Order BS-1A2B3C4D",
            prefill: { name: "Asha Rao", contact: "9876543210" },
        });
        options.modal.ondismiss();
        await result;
    });

    it("has the server check the payment and resolves with the paid order", async () => {
        const result = payForCart(address);
        await opened();
        options.handler(response);
        await expect(result).resolves.toBe(paidOrder);
        expect(confirmPayment).toHaveBeenCalledWith(response);
    });

    it("resolves with null when the shopper closes the window without paying", async () => {
        const result = payForCart(address);
        await opened();
        options.modal.ondismiss();
        await expect(result).resolves.toBeNull();
        expect(confirmPayment).not.toHaveBeenCalled();
    });

    it("does not let the window closing after payment beat the server's answer", async () => {
        let answer;
        confirmPayment.mockReturnValue(new Promise((resolve) => (answer = resolve)));
        const result = payForCart(address);
        await opened();
        options.handler(response);
        options.modal.ondismiss();
        answer({ order: paidOrder });
        await expect(result).resolves.toBe(paidOrder);
    });

    it("rejects with the server's error when the payment does not check out", async () => {
        const error = new Error("The payment could not be verified");
        confirmPayment.mockRejectedValue(error);
        const result = payForCart(address);
        await opened();
        options.handler(response);
        await expect(result).rejects.toBe(error);
    });

    it("rejects, without opening anything, when the order cannot be started", async () => {
        const error = Object.assign(new Error("Your cart is empty"), { status: 400 });
        startCheckout.mockRejectedValue(error);
        await expect(payForCart(address)).rejects.toBe(error);
        expect(loadRazorpay).not.toHaveBeenCalled();
        expect(open).not.toHaveBeenCalled();
    });

    it("rejects when the payment script cannot be loaded", async () => {
        const error = new Error("Could not load the payment window. Check your connection and try again.");
        loadRazorpay.mockRejectedValue(error);
        await expect(payForCart(address)).rejects.toBe(error);
        expect(open).not.toHaveBeenCalled();
    });
});