const express = require("express");
const { AppError, ErrorCodes } = require("../errors");
const { asyncHandler } = require("../middleware/asyncHandler");
const { validate } = require("../middleware/validate");
const { shippingAddressSchema, paymentConfirmSchema } = require("../schemas/checkout");
const { createOrder, payOrder } = require("../services/orders");

/**
 * Paying for the cart. Both routes need a Firebase token; the cart and orders are the token's own.
 *   POST /checkout   the shipping address (see schemas/checkout.js)
 *     201 { orderNumber, razorpayOrderId, amountPaise, currency, expiresAt, keyId }
 *     400 empty cart or bad address, 409 OUT_OF_STOCK (details.lines), 503 payments not set up,
 *     502 Razorpay did not answer.
 *   POST /checkout/verify   { razorpayOrderId, razorpayPaymentId, razorpaySignature } from the payment window
 *     200 { order } once paid (asking again just returns it). 400 if the signature does not match,
 *     404 not the user's order, 409 the order timed out and the books sold out (a refund is due).
 * The amount is worked out here from the cart; the browser cannot choose it. keyId is the public
 * Razorpay key the page needs to open the payment window. Strict rate limit.
 */
module.exports = function checkoutRouter({ getDb, auth, razorpay, limiter }) {
    const router = express.Router();
    // say so before any stock is set aside or any signature is checked
    const needPayments = (req, res, next) =>
        next(razorpay.configured ? undefined : new AppError("Payments are not set up on this server", 503, ErrorCodes.PAYMENT_ERROR));

    router.post(
        "/checkout",
        auth.verifyToken,
        limiter,
        validate({ body: shippingAddressSchema }),
        needPayments,
        asyncHandler(async (req, res) => {
            const order = await createOrder(await getDb(), razorpay, req.user.uid, req.body);
            res.status(201).json({ ...order, keyId: razorpay.keyId });
        }),
    );

    router.post(
        "/checkout/verify",
        auth.verifyToken,
        limiter,
        validate({ body: paymentConfirmSchema }),
        needPayments,
        asyncHandler(async (req, res) => {
            res.json({ order: await payOrder(await getDb(), razorpay, req.user.uid, req.body) });
        }),
    );

    return router;
};