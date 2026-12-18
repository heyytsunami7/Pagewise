import { apiFetch } from "./client";

// The checkout API. Both calls need a logged-in user (apiFetch attaches the token).

// Start paying for the cart. address is the shipping form: { name, phone, line1, line2?, city, state, pincode }.
// Resolves with what the Razorpay window needs: { orderNumber, razorpayOrderId, amountPaise, currency,
// expiresAt, keyId }. The server works the amount out from the cart. Rejects with a 400 for an empty
// cart or a bad address (details lists the fields), 409 if a book is gone or short, 503 if payments
// are not set up.
export const startCheckout = (address) => apiFetch("/checkout", { method: "POST", body: address });

// Tell the server the shopper has paid. response is what Razorpay's window hands to its handler:
// { razorpay_order_id, razorpay_payment_id, razorpay_signature }. Resolves with { order } (the paid
// order); rejects with a 400 if the signature does not match, or a 409 if the order timed out and
// the books sold out, in which case the payment will be refunded.
export const confirmPayment = (response) =>
    apiFetch("/checkout/verify", {
        method: "POST",
        body: {
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
        },
    });