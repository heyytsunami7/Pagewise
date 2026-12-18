const { z } = require("zod");

// Query strings arrive as text, and forms often send empty values. Treat "" as absent.
const optional = (schema) => z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

// GET /orders: strict, like the book lists (no unknown keys, no operators).
const orderListQuerySchema = z
    .strictObject({
        page: optional(z.coerce.number().int().min(1).max(1000)),
        limit: optional(z.coerce.number().int().min(1).max(50)),
    })
    .transform((query) => ({ page: query.page ?? 1, limit: query.limit ?? 10 }));

// GET /orders/:orderNumber, as printed on the receipt: BS- and 8 hex digits
const orderParamsSchema = z.strictObject({
    orderNumber: z.string().regex(/^BS-[0-9A-F]{8}$/i, "Must be a valid order number"),
});

module.exports = { orderListQuerySchema, orderParamsSchema };