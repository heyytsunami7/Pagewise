const express = require("express");
const { AppError, ErrorCodes } = require("../errors");
const { asyncHandler } = require("../middleware/asyncHandler");
const { validate } = require("../middleware/validate");
const { shippingAddressSchema } = require("../schemas/checkout");
const { createOrder } = require("../services/orders");

/**
 * Starting to pay for the cart. Needs a Firebase token; the cart is the token's user's own.
 *   POST /checkout   the shipping address (see schemas/checkout.js)
 *     201 { orderNumber, razorpayOrderId, amountPaise, currency, expiresAt, keyId }
 *     400 empty cart or bad address, 409 OUT_OF_STOCK (details.lines), 503 payments not set up,
 *     502 Razorpay did not answer.
 * The amount is worked out here from the cart; the browser cannot choose it. keyId is the public
 * Razorpay key the page needs to open the payment window. Strict rate limit.
 */
module.exports = function checkoutRouter({ getDb, auth, razorpay, limiter }) {
    const router = express.Router();

    router.post(
        "/checkout",
        auth.verifyToken,
        limiter,
        validate({ body: shippingAddressSchema }),
        asyncHandler(async (req, res) => {
            // say so before any stock is set aside
            if (!razorpay.configured) throw new AppError("Payments are not set up on this server", 503, ErrorCodes.PAYMENT_ERROR);
            const order = await createOrder(await getDb(), razorpay, req.user.uid, req.body);
            res.status(201).json({ ...order, keyId: razorpay.keyId });
        }),
    );

    return router;
};