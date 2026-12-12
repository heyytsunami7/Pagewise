const { z } = require("zod");

// An empty value (?limit=) counts as not sent.
const optional = (schema) =>
    z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

/**
 * Query for the home page lists (/books/featured, /books/new, /books/best-sellers).
 * Strict, so unknown keys such as ?limit[$gt]=1 are rejected with a 400. A missing limit stays
 * undefined, and the service then uses its own default for that list.
 */
const homeListQuerySchema = z.strictObject({
    limit: optional(z.coerce.number().int().min(1).max(24)),
});

module.exports = { homeListQuerySchema };