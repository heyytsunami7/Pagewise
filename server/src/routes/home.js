const express = require("express");
const { asyncHandler } = require("../middleware/asyncHandler");
const { validate } = require("../middleware/validate");
const { homeListQuerySchema } = require("../schemas/homeQuery");
const {
    featuredBooks,
    newArrivals,
    bestSellers,
    categoryCounts,
    publicStats,
} = require("../services/home");

/**
 * Public routes for the home page. No login needed.
 *   GET /books/featured       the hand-picked books     { books }  (?limit=1..24, default 12)
 *   GET /books/new            the newest books          { books }  (?limit=1..24, default 8)
 *   GET /books/best-sellers   ranked by copies sold     { books }  (?limit=1..24, default 8)
 *   GET /categories           every category with its number of books: { categories: [{ category, count }] }
 *   GET /stats                real counts for the hero: { books, categories, freeToRead }
 * The book lists use the same card fields as GET /books. This router is mounted before the books
 * router, so "featured" is never read as a book id.
 */
module.exports = function homeRouter({ getDb }) {
    const router = express.Router();

    const bookList = (path, fetchBooks) =>
        router.get(
            path,
            validate({ query: homeListQuerySchema }),
            asyncHandler(async (req, res) => {
                const db = await getDb();
                res.json({ books: await fetchBooks(db, req.query) });
            }),
        );

    bookList("/books/featured", featuredBooks);
    bookList("/books/new", newArrivals);
    bookList("/books/best-sellers", bestSellers);

    router.get(
        "/categories",
        asyncHandler(async (req, res) => {
            const db = await getDb();
            res.json({ categories: await categoryCounts(db) });
        }),
    );

    router.get(
        "/stats",
        asyncHandler(async (req, res) => {
            const db = await getDb();
            res.json(await publicStats(db));
        }),
    );

    return router;
};