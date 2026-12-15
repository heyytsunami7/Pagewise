const { SHIPPING_FLAT_PAISE, FREE_SHIPPING_THRESHOLD_PAISE } = require("../constants");

/**
 * The money for a cart. lines is [{ pricePaise, qty }], both whole numbers (price in paise).
 * Shipping is a flat fee, free once the subtotal reaches the free-shipping threshold, and
 * nothing for an empty cart. The server always works this out itself; a total sent by the
 * browser is never trusted.
 *
 * Returns { itemCount, subtotalPaise, shippingPaise, totalPaise, freeShippingRemainingPaise },
 * where the last one is how much more to add for free shipping (0 once there, or when empty).
 */
function computeTotals(lines) {
    let subtotalPaise = 0;
    let itemCount = 0;
    for (const { pricePaise, qty } of lines) {
        if (!Number.isInteger(pricePaise) || pricePaise < 0 || !Number.isInteger(qty) || qty < 1) {
            throw new TypeError("Cart lines need a whole price in paise and a whole quantity of at least 1");
        }
        subtotalPaise += pricePaise * qty;
        itemCount += qty;
    }

    const empty = itemCount === 0;
    const shippingPaise = empty || subtotalPaise >= FREE_SHIPPING_THRESHOLD_PAISE ? 0 : SHIPPING_FLAT_PAISE;
    return {
        itemCount,
        subtotalPaise,
        shippingPaise,
        totalPaise: subtotalPaise + shippingPaise,
        freeShippingRemainingPaise: empty ? 0 : Math.max(0, FREE_SHIPPING_THRESHOLD_PAISE - subtotalPaise),
    };
}

module.exports = { computeTotals };