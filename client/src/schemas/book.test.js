import { describe, it, expect } from "vitest";
import { bookFormSchema, bookToForm, bookChanges, EMPTY_BOOK_FORM, fieldErrorsFromApi } from "./book";
import { validateForm } from "@/utils/validateForm";

const valid = {
    ...EMPTY_BOOK_FORM,
    title: "The Hobbit",
    authors: "J. R. R. Tolkien",
    description: "A hobbit goes on an adventure.",
    category: "Fantasy",
    coverUrl: "https://covers.openlibrary.org/b/id/1-L.jpg",
    price: "449",
    stock: "12",
};
const check = (over = {}) => validateForm(bookFormSchema, { ...valid, ...over });
const errorsFor = (over) => check(over).errors;

describe("bookFormSchema: a good form", () => {
    it("becomes the body the API expects, leaving optional boxes out", () => {
        const { data, errors } = check();
        expect(errors).toBeNull();
        expect(data).toEqual({
            title: "The Hobbit",
            authors: ["J. R. R. Tolkien"],
            description: "A hobbit goes on an adventure.",
            category: "Fantasy",
            coverUrl: "https://covers.openlibrary.org/b/id/1-L.jpg",
            pricePaise: 44900,
            stock: 12,
            subjects: [],
            isFeatured: false,
        });
        expect(data).not.toHaveProperty("price");
        expect(data.readUrl).toBeUndefined();
        expect(data.isbn).toBeUndefined();
        expect(data.pageCount).toBeUndefined();
    });

    it("keeps every optional box that was filled in", () => {
        const { data } = check({
            subjects: "Dragons, Adventure",
            readUrl: " https://www.gutenberg.org/ebooks/1 ",
            externalUrl: "https://openlibrary.org/works/OL1W",
            isbn: "978-0-261-10221-7",
            pageCount: "310",
            publishedYear: "1937",
            isFeatured: true,
        });
        expect(data.subjects).toEqual(["Dragons", "Adventure"]);
        expect(data.readUrl).toBe("https://www.gutenberg.org/ebooks/1");
        expect(data.externalUrl).toBe("https://openlibrary.org/works/OL1W");
        expect(data.isbn).toBe("9780261102217");
        expect(data.pageCount).toBe(310);
        expect(data.publishedYear).toBe(1937);
        expect(data.isFeatured).toBe(true);
    });
});

describe("bookFormSchema: text fields", () => {
    it("needs a title, a description and a cover link", () => {
        expect(errorsFor({ title: "  " }).title).toBe("Enter the title");
        expect(errorsFor({ description: "" }).description).toBe("Enter the description");
        expect(errorsFor({ coverUrl: "" }).coverUrl).toBe("The cover link must start with http:// or https://");
    });

    it("trims the title and keeps it within 200 characters", () => {
        expect(check({ title: "  Padded  " }).data.title).toBe("Padded");
        expect(errorsFor({ title: "a".repeat(201) }).title).toBe("The title can be at most 200 characters");
        expect(errorsFor({ title: "a".repeat(200) })).toBeNull();
    });

    it("keeps the description within 5000 characters", () => {
        expect(errorsFor({ description: "a".repeat(5001) }).description).toBe("The description can be at most 5000 characters");
    });

    it("only takes a category from the list", () => {
        expect(errorsFor({ category: "" }).category).toBe("Choose a category");
        expect(errorsFor({ category: "Cooking" }).category).toBe("Choose a category");
    });
});

describe("bookFormSchema: authors and subjects", () => {
    it("splits on commas and new lines, trims, and drops blanks", () => {
        expect(check({ authors: "  A One , B Two,, \nC Three " }).data.authors).toEqual(["A One", "B Two", "C Three"]);
    });

    it("needs one to five authors, each up to 100 characters", () => {
        expect(errorsFor({ authors: " , " }).authors).toBe("Enter at least 1 author");
        expect(errorsFor({ authors: "a,b,c,d,e,f" }).authors).toBe("At most 5 authors");
        expect(errorsFor({ authors: "a".repeat(101) }).authors).toBe("Each author can be at most 100 characters");
    });

    it("allows no subjects, but not more than ten of up to 40 characters", () => {
        expect(check({ subjects: "" }).data.subjects).toEqual([]);
        expect(errorsFor({ subjects: "1,2,3,4,5,6,7,8,9,10,11" }).subjects).toBe("At most 10 subjects");
        expect(errorsFor({ subjects: "a".repeat(41) }).subjects).toBe("Each subject can be at most 40 characters");
    });
});

describe("bookFormSchema: price and stock", () => {
    it("turns rupees into paise without floating-point slips", () => {
        expect(check({ price: "449" }).data.pricePaise).toBe(44900);
        expect(check({ price: "449.5" }).data.pricePaise).toBe(44950);
        expect(check({ price: "1.29" }).data.pricePaise).toBe(129);
        expect(check({ price: "19.99" }).data.pricePaise).toBe(1999);
    });

    it("only takes a plain amount with up to two decimals", () => {
        const message = "Enter a price in rupees, like 449 or 449.50";
        for (const bad of ["", "abc", "-5", "4.999", "₹449", "1e3", "4,49"]) expect(errorsFor({ price: bad }).price).toBe(message);
    });

    it("keeps the price between ₹1 and ₹10,000", () => {
        const message = "The price must be between ₹1 and ₹10,000";
        expect(errorsFor({ price: "0.5" }).price).toBe(message);
        expect(errorsFor({ price: "10000.01" }).price).toBe(message);
        expect(check({ price: "1" }).data.pricePaise).toBe(100);
        expect(check({ price: "10000" }).data.pricePaise).toBe(1000000);
    });

    it("needs stock as a whole number from 0 to 10000", () => {
        expect(check({ stock: "0" }).data.stock).toBe(0);
        expect(errorsFor({ stock: "" }).stock).toBe("Enter the stock");
        expect(errorsFor({ stock: "2.5" }).stock).toBe("Enter the stock");
        expect(errorsFor({ stock: "-1" }).stock).toBe("Enter the stock");
        expect(errorsFor({ stock: "10001" }).stock).toBe("stock must be between 0 and 10000");
    });
});

describe("bookFormSchema: links", () => {
    it("takes only http and https links, never javascript: or data:", () => {
        for (const bad of ["javascript:alert(1)", "data:text/html,hi", "ftp://x.org", "not a link"]) {
            expect(errorsFor({ coverUrl: bad }).coverUrl).toBe("The cover link must start with http:// or https://");
            expect(errorsFor({ readUrl: bad }).readUrl).toBe("The read link must start with http:// or https://");
        }
    });

    it("lets the read and web links stay empty", () => {
        expect(errorsFor({ readUrl: "", externalUrl: "   " })).toBeNull();
    });
});

describe("bookFormSchema: ISBN, pages and year", () => {
    it("accepts an ISBN with dashes or spaces, and a final X", () => {
        expect(check({ isbn: "0-306-40615-2" }).data.isbn).toBe("0306406152");
        expect(check({ isbn: "080442957x" }).data.isbn).toBe("080442957X");
        expect(check({ isbn: "978 0 306 40615 7" }).data.isbn).toBe("9780306406157");
    });

    it("rejects an ISBN of the wrong length", () => {
        expect(errorsFor({ isbn: "12345" }).isbn).toBe("Enter a valid ISBN-10 or ISBN-13");
        expect(errorsFor({ isbn: "97803064061570" }).isbn).toBe("Enter a valid ISBN-10 or ISBN-13");
    });

    it("keeps page count between 1 and 10000 and year between 1000 and next year", () => {
        expect(errorsFor({ pageCount: "0" }).pageCount).toBe("Page count must be between 1 and 10000");
        expect(errorsFor({ pageCount: "ten" }).pageCount).toBe("Page count must be a whole number");
        expect(errorsFor({ publishedYear: "999" }).publishedYear).toMatch(/^Year must be between 1000 and \d{4}$/);
        expect(errorsFor({ publishedYear: String(new Date().getFullYear() + 2) }).publishedYear).toBeTruthy();
        expect(check({ publishedYear: String(new Date().getFullYear() + 1) }).errors).toBeNull();
    });
});

describe("bookFormSchema: many mistakes", () => {
    it("reports each wrong box once, and nothing for the right ones", () => {
        const errors = errorsFor({ title: "", price: "x", stock: "" });
        expect(Object.keys(errors).sort()).toEqual(["price", "stock", "title"]);
    });

    it("an empty form lists every required box", () => {
        const { errors } = validateForm(bookFormSchema, EMPTY_BOOK_FORM);
        expect(Object.keys(errors).sort()).toEqual(["authors", "category", "coverUrl", "description", "price", "stock", "title"]);
    });
});

describe("fieldErrorsFromApi", () => {
    it("blames the ISBN box for a 409", () => {
        expect(fieldErrorsFromApi({ status: 409, details: { field: "isbn" } })).toEqual({ isbn: "Another book already has this ISBN" });
    });

    it("turns the server's field list into messages under the right boxes, price included", () => {
        const error = {
            status: 400,
            details: [
                { path: "pricePaise", message: "Too small" },
                { path: "authors.0", message: "Too long" },
                { path: "pricePaise", message: "second message is ignored" },
            ],
        };
        expect(fieldErrorsFromApi(error)).toEqual({ price: "Too small", authors: "Too long" });
    });

    it("ignores fields the form does not have, and other kinds of error", () => {
        expect(fieldErrorsFromApi({ status: 400, details: [{ path: "source", message: "x" }] })).toEqual({});
        expect(fieldErrorsFromApi({ status: 500, details: null })).toEqual({});
        expect(fieldErrorsFromApi({ status: 409, details: { field: "other" } })).toEqual({});
        expect(fieldErrorsFromApi(new Error("offline"))).toEqual({});
        expect(fieldErrorsFromApi(undefined)).toEqual({});
    });

});

describe("bookToForm", () => {
    const book = {
        title: "The Hobbit",
        authors: ["J. R. R. Tolkien", "Someone Else"],
        description: "A hobbit.",
        category: "Fantasy",
        coverUrl: "https://x.org/c.jpg",
        pricePaise: 44950,
        stock: 12,
        subjects: ["Dragons", "Adventure"],
        isbn: "9780261102217",
        pageCount: 310,
        isFeatured: true,
    };

    it("shows every field as text, price in rupees, lists joined with commas", () => {
        expect(bookToForm(book)).toEqual({
            title: "The Hobbit",
            authors: "J. R. R. Tolkien, Someone Else",
            description: "A hobbit.",
            category: "Fantasy",
            coverUrl: "https://x.org/c.jpg",
            price: "449.50",
            stock: "12",
            subjects: "Dragons, Adventure",
            readUrl: "",
            externalUrl: "",
            isbn: "9780261102217",
            pageCount: "310",
            publishedYear: "",
            isFeatured: true,
        });
    });

    it("writes whole rupees without decimals, and keeps zero stock", () => {
        expect(bookToForm({ ...book, pricePaise: 44900 }).price).toBe("449");
        expect(bookToForm({ ...book, stock: 0 }).stock).toBe("0");
    });

    it("copes with optional fields that are missing", () => {
        const form = bookToForm({ title: "T", pricePaise: 100 });
        expect(form.authors).toBe("");
        expect(form.subjects).toBe("");
        expect(form.isFeatured).toBe(false);
    });

    it("gives a form that checks out and sends back the same book", () => {
        const { data, errors } = validateForm(bookFormSchema, bookToForm(book));
        expect(errors).toBeNull();
        expect(bookChanges(book, data)).toEqual({});
    });
});

describe("bookChanges", () => {
    const book = {
        title: "The Hobbit",
        authors: ["A"],
        description: "A hobbit goes on an adventure.",
        category: "Fantasy",
        coverUrl: "https://covers.openlibrary.org/b/id/1-L.jpg",
        pricePaise: 44900,
        stock: 12,
        subjects: [],
        isFeatured: false,
        isbn: "9780261102217",
        pageCount: 310,
    };
    const edit = (over) => {
        const { data } = validateForm(bookFormSchema, { ...bookToForm(book), ...over });
        return bookChanges(book, data);
    };

    it("sends nothing when nothing changed", () => {
        expect(edit({})).toEqual({});
    });

    it("sends only the fields that changed", () => {
        expect(edit({ price: "399.50", stock: "3" })).toEqual({ pricePaise: 39950, stock: 3 });
    });

    it("sends a changed list whole, and ignores one that only looks different", () => {
        expect(edit({ authors: "A, B" })).toEqual({ authors: ["A", "B"] });
        expect(edit({ authors: "  A ,, " })).toEqual({});
    });

    it("sends null for an optional box that was emptied, so the server removes it", () => {
        expect(edit({ isbn: "", pageCount: "" })).toEqual({ isbn: null, pageCount: null });
    });

    it("sends nothing for an optional box that was empty and still is", () => {
        expect(edit({ readUrl: "" })).toEqual({});
    });

    it("sends a newly filled optional box, and the featured switch", () => {
        expect(edit({ readUrl: "https://www.gutenberg.org/ebooks/1", isFeatured: true })).toEqual({
            readUrl: "https://www.gutenberg.org/ebooks/1",
            isFeatured: true,
        });
    });

    it("treats a book with no isFeatured as not featured", () => {
        const plain = { ...book };
        delete plain.isFeatured;
        const { data } = validateForm(bookFormSchema, bookToForm(plain));
        expect(bookChanges(plain, data)).toEqual({});
    });
});