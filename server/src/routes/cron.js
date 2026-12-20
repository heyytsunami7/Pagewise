const crypto = require("node:crypto");
const express = require("express");
const { AppError } = require("../errors");
const { asyncHandler } = require("../middleware/asyncHandler");
const { releaseExpiredOrders } = require("../services/orders");

// compare digests, so the check takes the same time wherever the first wrong character is
const digest = (text) => crypto.createHash("sha256").update(text).digest();

/**
 * Jobs that a scheduler calls (Vercel cron, see vercel.json). Vercel sends
 * "Authorization: Bearer <CRON_SECRET>"; without a secret set, the route refuses everyone.
 *   GET /cron/release-orders   cancel unpaid checkouts that ran out of time and give their books back
 *                              -> { released }
 */
module.exports = function cronRouter({ getDb, secret }) {
    const router = express.Router();

    router.get(
        "/cron/release-orders",
        asyncHandler(async (req, res) => {
            if (!secret) throw AppError.forbidden("Cron is not configured");
            const given = (req.headers.authorization || "").replace(/^Bearer /, "");
            if (!crypto.timingSafeEqual(digest(given), digest(secret))) throw AppError.unauthorized("Wrong cron secret");
            res.json({ released: await releaseExpiredOrders(await getDb()) });
        }),
    );

    return router;
};