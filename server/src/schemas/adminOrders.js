const { z } = require("zod");

// Query strings arrive as text, and forms often send empty values. Treat "" as absent.
const optional = (schema) => z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

// "all" is every order that was paid for (paid, shipped, delivered). "refund" is the cancelled orders
// marked payment.refundNeeded (paid, but the books sold out). Checkouts still waiting for payment,
// and ones that timed out unpaid, are not orders and are not listed.
const ADMIN_ORDER_FILTERS = Object.freeze(["all", "paid", "shipped", "delivered", "refund"]);

// GET /admin/orders: strict, like the other lists.
const adminOrderListQuerySchema = z
    .strictObject({
        page: optional(z.coerce.number().int().min(1).max(1000)),
        limit: optional(z.coerce.number().int().min(1).max(100)),
        status: optional(z.enum(ADMIN_ORDER_FILTERS)),
    })
    .transform((query) => ({ page: query.page ?? 1, limit: query.limit ?? 20, status: query.status ?? "all" }));

// PATCH /admin/orders/:orderNumber: the only change an admin makes is to move an order along.
const adminOrderStatusSchema = z.strictObject({ status: z.enum(["shipped", "delivered"]) });

module.exports = { adminOrderListQuerySchema, adminOrderStatusSchema, ADMIN_ORDER_FILTERS };