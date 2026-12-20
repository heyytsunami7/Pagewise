const express = require("express");
const { asyncHandler } = require("../middleware/asyncHandler");
const { getStats } = require("../services/adminStats");

/**
 * GET /admin/stats: the numbers for the admin overview (see services/adminStats). Needs a login
 * and an admin email.
 */
module.exports = function adminStatsRouter({ getDb, auth }) {
    const router = express.Router();

    router.get(
        "/admin/stats",
        auth.verifyToken,
        auth.requireAdmin,
        asyncHandler(async (req, res) => {
            res.json(await getStats(await getDb()));
        }),
    );

    return router;
};