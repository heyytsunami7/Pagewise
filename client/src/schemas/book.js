import { z } from "zod";
import { CATEGORIES } from "@/constants";

// The admin book form. Every input gives text, so this turns the text into what the API wants:
// "449" rupees becomes 44900 paise, "Tolkien, Lewis" becomes ["Tolkien", "Lewis"], an empty optional
// box becomes undefined. The limits mirror server/src/schemas/book.js; the server checks them again.

export const EMPTY_BOOK_FORM = Object.freeze({
    title: "",
    authors: "",
    description: "",
    category: "",
    coverUrl: "",
    price: "",
    stock: "",
    subjects: "",
    readUrl: "",
    externalUrl: "",
    isbn: "",
    pageCount: "",
    publishedYear: "",
    isFeatured: false,
});

function isHttpUrl(value) {
    try {
        const { protocol } = new URL(value);
        return protocol === "http:" || protocol === "https:";
    } catch {
        return false;
    }
}

const required = (label, max) =>
    z.string().trim().min(1, `Enter the ${label}`).max(max, `The ${label} can be at most ${max} characters`);

// "a, b, c" (or one per line) becomes ["a", "b", "c"]; blanks are dropped
const list = (what, { min, max, itemMax }) =>
    z
        .string()
        .transform((value) => value.split(/[,\n]/).map((item) => item.trim()).filter(Boolean))
        .pipe(
            z
                .array(z.string().max(itemMax, `Each ${what} can be at most ${itemMax} characters`))
                .min(min, min ? `Enter at least ${min} ${what}` : "")
                .max(max, `At most ${max} ${what}s`),
        );

const url = (label, { optional }) =>
    z
        .string()
        .trim()
        .max(2000, `The ${label} is too long`)
        .refine((value) => (optional && value === "") || isHttpUrl(value), `The ${label} must start with http:// or https://`)
        .transform((value) => value || undefined);

// a whole number written in a box; "" means none
const whole = (label, { min, max, optional }) =>
    z
        .string()
        .trim()
        .refine((value) => (optional && value === "") || /^\d+$/.test(value), optional ? `${label} must be a whole number` : `Enter the ${label}`)
        .transform((value) => (value === "" ? undefined : Number(value)))
        .refine((value) => value === undefined || (value >= min && value <= max), `${label} must be between ${min} and ${max}`);

export const bookFormSchema = z
    .object({
        title: required("title", 200),
        authors: list("author", { min: 1, max: 5, itemMax: 100 }),
        description: required("description", 5000),
        category: z.string().refine((value) => CATEGORIES.includes(value), "Choose a category"),
        coverUrl: url("cover link", { optional: false }),
        price: z
            .string()
            .trim()
            .refine((value) => /^\d+(\.\d{1,2})?$/.test(value), "Enter a price in rupees, like 449 or 449.50")
            .transform((value) => Math.round(Number(value) * 100))
            .refine((paise) => paise >= 100 && paise <= 1000000, "The price must be between ₹1 and ₹10,000"),
        stock: whole("stock", { min: 0, max: 10000, optional: false }),
        subjects: list("subject", { min: 0, max: 10, itemMax: 40 }),
        readUrl: url("read link", { optional: true }),
        externalUrl: url("web link", { optional: true }),
        isbn: z
            .string()
            .trim()
            .transform((value) => value.replace(/[-\s]/g, "").toUpperCase())
            .refine((value) => value === "" || /^(\d{9}[\dX]|\d{13})$/.test(value), "Enter a valid ISBN-10 or ISBN-13")
            .transform((value) => value || undefined),
        pageCount: whole("Page count", { min: 1, max: 10000, optional: true }),
        publishedYear: whole("Year", { min: 1000, max: new Date().getFullYear() + 1, optional: true }),
        isFeatured: z.boolean(),
    })
    // the form says "price" (rupees); the API says pricePaise
    .transform(({ price, ...rest }) => ({ ...rest, pricePaise: price }));

// The form's field names are not all the API's: the form has "price" in rupees, the API has pricePaise.
const API_FIELD_TO_FORM_FIELD = { pricePaise: "price" };

/**
 * Field messages from a failed save, for showing under the right boxes: { isbn: "..." }.
 * A 409 means the ISBN belongs to another book; a 400 lists the fields the server rejected.
 * Returns {} for any other error (show its message in a toast instead).
 */
export function fieldErrorsFromApi(error) {
    if (error?.status === 409 && error.details?.field === "isbn") return { isbn: "Another book already has this ISBN" };
    if (error?.status !== 400 || !Array.isArray(error.details)) return {};
    const errors = {};
    for (const { path, message } of error.details) {
        const api = String(path).split(".")[0];
        const field = API_FIELD_TO_FORM_FIELD[api] ?? api;
        if (field in EMPTY_BOOK_FORM && !(field in errors)) errors[field] = message;
    }
    return errors;
}


const text = (value) => (value == null ? "" : String(value));
const rupees = (paise) => (paise % 100 === 0 ? String(paise / 100) : (paise / 100).toFixed(2));

/** A book from the API, as the edit form's boxes show it (everything is text). */
export function bookToForm(book) {
    return {
        title: text(book.title),
        authors: (book.authors ?? []).join(", "),
        description: text(book.description),
        category: text(book.category),
        coverUrl: text(book.coverUrl),
        price: rupees(book.pricePaise),
        stock: text(book.stock),
        subjects: (book.subjects ?? []).join(", "),
        readUrl: text(book.readUrl),
        externalUrl: text(book.externalUrl),
        isbn: text(book.isbn),
        pageCount: text(book.pageCount),
        publishedYear: text(book.publishedYear),
        isFeatured: Boolean(book.isFeatured),
    };
}

const REMOVABLE = ["readUrl", "externalUrl", "isbn", "pageCount", "publishedYear"];

/**
 * What to PATCH: only the fields that differ between the book and the checked form data
 * (what bookFormSchema returns). An optional box the admin emptied becomes null, which tells the
 * server to remove the field. Returns {} when nothing changed.
 */
export function bookChanges(book, data) {
    const changes = {};
    for (const [field, value] of Object.entries(data)) {
        const before = book[field];
        if (JSON.stringify(value) === JSON.stringify(before)) continue;
        if (value === undefined) {
            if (REMOVABLE.includes(field) && before !== undefined) changes[field] = null;
            continue;
        }
        // an absent isFeatured means false
        if (field === "isFeatured" && value === false && before === undefined) continue;
        changes[field] = value;
    }
    return changes;
}