const { LOW_STOCK } = require("../constants");

const PAID = { status: { $in: ["paid", "shipped", "delivered"] } };
const DAY_MS = 24 * 60 * 60 * 1000;

// shortcut: days are cut at midnight UTC, not India time (5:30 ahead), so an evening order can land
// on the next day's bar; store a timezone in the config if that matters.
const dayKey = (date) => date.toISOString().slice(0, 10);

/**
 * The numbers for the admin overview:
 *   totals  { revenuePaise, orders, toShip (paid, not yet shipped), activeBooks, lowStockBooks }
 *   daily   one entry per day for the last `days` days, oldest first, empty days included:
 *           { date: "2026-12-19", revenuePaise, orders }
 *   topBooks the 5 books with the most copies sold: { bookId, title, qty }
 * Revenue counts orders that were paid for (paid, shipped, delivered).
 */
async function getStats(db, { now = new Date(), days = 30 } = {}) {
    const orders = db.collection("orders");
    const books = db.collection("books");
    const since = new Date(`${dayKey(new Date(now.getTime() - (days - 1) * DAY_MS))}T00:00:00.000Z`);
    const sum = { revenuePaise: { $sum: "$totals.totalPaise" }, orders: { $sum: 1 } };

    const [overall, perDay, top, toShip, activeBooks, lowStockBooks] = await Promise.all([
        orders.aggregate([{ $match: PAID }, { $group: { _id: null, ...sum } }]).toArray(),
        orders
            .aggregate([
                { $match: { ...PAID, paidAt: { $gte: since } } },
                { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$paidAt" } }, ...sum } },
            ])
            .toArray(),
        orders
            .aggregate([
                { $match: PAID },
                { $unwind: "$items" },
                { $group: { _id: "$items.bookId", title: { $first: "$items.title" }, qty: { $sum: "$items.qty" } } },
                { $sort: { qty: -1, _id: 1 } },
                { $limit: 5 },
            ])
            .toArray(),
        orders.countDocuments({ status: "paid" }),
        books.countDocuments({ isActive: true }),
        books.countDocuments({ isActive: true, stock: { $lte: LOW_STOCK } }),
    ]);

    const byDay = new Map(perDay.map((day) => [day._id, day]));
    const daily = Array.from({ length: days }, (_, i) => {
        const date = dayKey(new Date(since.getTime() + i * DAY_MS));
        return { date, revenuePaise: byDay.get(date)?.revenuePaise ?? 0, orders: byDay.get(date)?.orders ?? 0 };
    });

    return {
        totals: { revenuePaise: overall[0]?.revenuePaise ?? 0, orders: overall[0]?.orders ?? 0, toShip, activeBooks, lowStockBooks },
        daily,
        topBooks: top.map(({ _id, title, qty }) => ({ bookId: _id, title, qty })),
    };
}

module.exports = { getStats };