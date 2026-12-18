const express = require("express");
const { asyncHandler } = require("../middleware/asyncHandler");
const { validate } = require("../middleware/validate");
const { orderParamsSchema } = require("../schemas/orders");
const { adminOrderListQuerySchema, adminOrderStatusSchema } = require("../schemas/adminOrders");
const { listAdminOrders, setOrderStatus } = require("../services/adminOrders");

/**
 * Admin order routes. Every route needs a login and an admin email.
 *   GET   /admin/orders                ?status=all|paid|shipped|delivered|refund&page=1&limit=20
 *   PATCH /admin/orders/:orderNumber   { status: "shipped" | "delivered" }: one step at a time, 409 otherwise
 */
module.exports = function adminOrdersRouter({ getDb, auth }) {
    const router = express.Router();

    router.use("/admin/orders", auth.verifyToken, auth.requireAdmin);

    router.get(
        "/admin/orders",
        validate({ query: adminOrderListQuerySchema }),
        asyncHandler(async (req, res) => {
            res.json(await listAdminOrders(await getDb(), req.query));
        }),
    );

    router.patch(
        "/admin/orders/:orderNumber",
        validate({ params: orderParamsSchema, body: adminOrderStatusSchema }),
        asyncHandler(async (req, res) => {
            res.json({ order: await setOrderStatus(await getDb(), req.params.orderNumber, req.body.status) });
        }),
    );

    return router;
};