const express = require("express");
const { asyncHandler } = require("../middleware/asyncHandler");
const { validate } = require("../middleware/validate");
const { orderListQuerySchema, orderParamsSchema } = require("../schemas/orders");
const { listOrders, getOrder } = require("../services/orders");

/**
 * The logged-in user's orders. Every route needs a Firebase token; orders are found by the user's
 * uid, never by anything in the request, so nobody can read another person's order.
 *   GET /orders                 ?page=1&limit=10  -> { orders, total, page, limit, totalPages }, newest first
 *   GET /orders/:orderNumber    -> { order }       404 if it is not theirs (or was never paid)
 * Only paid orders show; a checkout that was never paid for is not an order yet.
 */
module.exports = function ordersRouter({ getDb, auth }) {
    const router = express.Router();
    router.use("/orders", auth.verifyToken);

    router.get(
        "/orders",
        validate({ query: orderListQuerySchema }),
        asyncHandler(async (req, res) => {
            res.json(await listOrders(await getDb(), req.user.uid, req.query));
        }),
    );

    router.get(
        "/orders/:orderNumber",
        validate({ params: orderParamsSchema }),
        asyncHandler(async (req, res) => {
            res.json({ order: await getOrder(await getDb(), req.user.uid, req.params.orderNumber) });
        }),
    );

    return router;
};