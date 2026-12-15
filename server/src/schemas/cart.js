const { z } = require("zod");
const { MAX_QTY_PER_LINE } = require("../constants");

// A MongoDB ObjectId as 24 hex characters, the same rule the book routes use.
const bookId = z.string().regex(/^[a-f0-9]{24}$/i, "Must be a valid book id");
// Quantities must be real JSON numbers: "2" is rejected rather than guessed at.
const qty = z.number().int().min(1).max(MAX_QTY_PER_LINE);

// POST /cart/items: put a book in the cart (or add more of it)
const cartAddSchema = z.strictObject({ bookId, qty: qty.default(1) });

// PUT /cart/items/:bookId: set the quantity of one line
const cartSetQtySchema = z.strictObject({ qty });

// /cart/items/:bookId
const cartItemParamsSchema = z.strictObject({ bookId });

module.exports = { cartAddSchema, cartSetQtySchema, cartItemParamsSchema };