const express = require("express");
const { asyncHandler } = require("../middleware/asyncHandler");
const { validate } = require("../middleware/validate");
const { cartAddSchema, cartSetQtySchema, cartItemParamsSchema } = require("../schemas/cart");
const { getCart, addItem, setItemQty, removeItem, clearCart } = require("../services/cart");

/**
 * The logged-in user's cart. Every route needs a Firebase token; the cart is found by the user's
 * uid, never by anything in the request, so nobody can reach another person's cart.
 *   GET    /cart                  the cart: { items, totals }
 *   POST   /cart/items            { bookId, qty } put a book in, or add more of it
 *   PUT    /cart/items/:bookId    { qty } set the quantity of a line
 *   DELETE /cart/items/:bookId    take a book out
 *   DELETE /cart                  empty the cart
 * Each one answers with the whole cart as it is now.
 */
module.exports = function cartRouter({ getDb, auth }) {
    const router = express.Router();
    router.use("/cart", auth.verifyToken);

    router.get(
        "/cart",
        asyncHandler(async (req, res) => {
            res.json(await getCart(await getDb(), req.user.uid));
        }),
    );

    router.post(
        "/cart/items",
        validate({ body: cartAddSchema }),
        asyncHandler(async (req, res) => {
            const { bookId, qty } = req.body;
            res.json(await addItem(await getDb(), req.user.uid, bookId, qty));
        }),
    );

    router.put(
        "/cart/items/:bookId",
        validate({ params: cartItemParamsSchema, body: cartSetQtySchema }),
        asyncHandler(async (req, res) => {
            res.json(await setItemQty(await getDb(), req.user.uid, req.params.bookId, req.body.qty));
        }),
    );

    router.delete(
        "/cart/items/:bookId",
        validate({ params: cartItemParamsSchema }),
        asyncHandler(async (req, res) => {
            res.json(await removeItem(await getDb(), req.user.uid, req.params.bookId));
        }),
    );

    router.delete(
        "/cart",
        asyncHandler(async (req, res) => {
            res.json(await clearCart(await getDb(), req.user.uid));
        }),
    );

    return router;
};