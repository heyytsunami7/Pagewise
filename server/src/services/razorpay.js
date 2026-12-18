const crypto = require("node:crypto");
const { AppError, ErrorCodes } = require("../errors");

const API = "https://api.razorpay.com/v1";

/**
 * A small Razorpay client: it makes payment orders and checks payment signatures. It talks to the
 * REST API with fetch, so no SDK is needed. Without keys it still builds, but every call answers
 * 503, so the rest of the shop works while payments are not set up.
 *   const razorpay = createRazorpay({ keyId, keySecret });
 *   await razorpay.createOrder({ amountPaise: 49800, receipt: "BS-1A2B3C4D" }) -> { id, amountPaise, currency }
 *   razorpay.verifySignature({ orderId, paymentId, signature }) -> true / false
 * fetchImpl is for tests.
 */
function createRazorpay({ keyId, keySecret, fetchImpl = fetch } = {}) {
    const configured = Boolean(keyId && keySecret);

    function requireKeys() {
        if (!configured) throw new AppError("Payments are not set up on this server", 503, ErrorCodes.PAYMENT_ERROR);
    }

    async function createOrder({ amountPaise, receipt }) {
        requireKeys();
        if (!Number.isInteger(amountPaise) || amountPaise < 100) {
            throw new TypeError("amountPaise must be a whole number of at least 100 (Rs 1)");
        }
        let response;
        try {
            response = await fetchImpl(`${API}/orders`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
                },
                body: JSON.stringify({ amount: amountPaise, currency: "INR", receipt }),
                signal: AbortSignal.timeout(10000),
            });
        } catch {
            throw AppError.payment("Could not reach the payment provider");
        }
        const body = await response.json().catch(() => null);
        if (!response.ok || !body?.id) {
            throw AppError.payment("The payment provider did not accept the order", { status: response.status });
        }
        return { id: body.id, amountPaise: body.amount, currency: body.currency };
    }

    /** True when signature is the HMAC-SHA256 of "orderId|paymentId" made with the secret key. */
    function verifySignature({ orderId, paymentId, signature }) {
        requireKeys();
        if (typeof orderId !== "string" || typeof paymentId !== "string" || typeof signature !== "string") return false;
        const expected = crypto.createHmac("sha256", keySecret).update(`${orderId}|${paymentId}`).digest("hex");
        const given = Buffer.from(signature);
        const wanted = Buffer.from(expected);
        return given.length === wanted.length && crypto.timingSafeEqual(given, wanted);
    }

    return { configured, keyId, createOrder, verifySignature };
}

module.exports = { createRazorpay };