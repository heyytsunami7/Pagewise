// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import SingleBook from "./SingleBook";

// The router's loader hands the page its book; the related books come from the API.
const loader = vi.hoisted(() => ({ book: null }));
vi.mock("react-router-dom", async () => ({ ...(await vi.importActual("react-router-dom")), useLoaderData: () => loader.book }));
vi.mock("@/store/authStore", () => ({ useAuthStore: (select) => select({ user: null }) }));
const related = vi.hoisted(() => ({ result: { data: null, loading: true } }));
vi.mock("@/hooks/useFetch", () => ({ useFetch: () => related.result }));

afterEach(cleanup);

const book = {
    _id: "65a1b2c3d4e5f60718293a4b",
    title: "The Hobbit",
    authors: ["J. R. R. Tolkien"],
    category: "Fantasy",
    description: "A quiet hobbit is swept into a quest.",
    coverUrl: "https://covers.example.com/hobbit.jpg",
    pricePaise: 44900,
    stock: 12,
    pageCount: 310,
    publishedYear: 1937,
    isbn: "9780547928227",
    readUrl: "https://read.example.com/hobbit",
};

const show = (overrides = {}, relatedResult = { data: { books: [] }, loading: false }) => {
    loader.book = { ...book, ...overrides };
    related.result = relatedResult;
    return render(
        <MemoryRouter>
            <SingleBook />
        </MemoryRouter>,
    );
};

describe("SingleBook", () => {
    it("has the quantity stepper and Add to cart", () => {
        show();
        expect(screen.getByRole("group", { name: "Quantity" })).toBeTruthy();
        expect(screen.getByRole("button", { name: "Add to cart" })).toBeTruthy();
    });

    it("shows Sold out instead of Add to cart when there is no stock", () => {
        show({ stock: 0 });
        expect(screen.getByRole("button", { name: "Sold out" }).disabled).toBe(true);
        expect(screen.queryByRole("button", { name: "Add to cart" })).toBeNull();
    });
    it("shows the title, author, category, price and description", () => {
        show();
        expect(screen.getByRole("heading", { level: 1, name: "The Hobbit" })).toBeTruthy();
        expect(screen.getByText("by J. R. R. Tolkien")).toBeTruthy();
        expect(screen.getByText("Fantasy")).toBeTruthy();
        expect(screen.getByText("₹449")).toBeTruthy();
        expect(screen.getByText("A quiet hobbit is swept into a quest.")).toBeTruthy();
    });

    it("sets the tab title to the book", () => {
        show();
        expect(document.title).toBe("The Hobbit | Pagewise");
    });

    it("shows the cover picture with the title as its alt text", () => {
        show();
        expect(screen.getByRole("img", { name: "The Hobbit" }).getAttribute("src")).toBe(book.coverUrl);
    });

    it("shows how many copies are left", () => {
        show({ stock: 3 });
        expect(screen.getByText("Only 3 left")).toBeTruthy();
        cleanup();
        show({ stock: 0 });
        // the badge by the price, and the disabled button
        expect(screen.getAllByText("Sold out")).toHaveLength(2);
    });

    it("lists pages, year and ISBN, leaving out what the book does not have", () => {
        show();
        expect(screen.getByText(/310 pages/).textContent).toBe("310 pages  ·  Published 1937  ·  ISBN 9780547928227");
        cleanup();
        show({ pageCount: undefined, publishedYear: undefined, isbn: undefined });
        expect(screen.queryByText(/pages|Published|ISBN/)).toBeNull();
    });

    it("links to the free read-online page in a new tab, only when there is one", () => {
        show();
        const link = screen.getByRole("link", { name: "Read it online" });
        expect(link.getAttribute("href")).toBe(book.readUrl);
        expect(link.getAttribute("target")).toBe("_blank");
        expect(link.getAttribute("rel")).toBe("noopener noreferrer");
        cleanup();
        show({ readUrl: undefined });
        expect(screen.queryByRole("link", { name: "Read it online" })).toBeNull();
    });

    it("shows related books as cards", () => {
        const other = { _id: "65a1b2c3d4e5f60718293a4c", title: "The Silmarillion", authors: ["J. R. R. Tolkien"], pricePaise: 59900, stock: 4 };
        show({}, { data: { books: [other] }, loading: false });
        expect(screen.getByRole("heading", { name: "The Silmarillion" })).toBeTruthy();
        expect(screen.getByRole("region", { name: "More like this" })).toBeTruthy();
    });

    it("leaves out the related section when there are none", () => {
        show({}, { data: { books: [] }, loading: false });
        expect(screen.queryByRole("region", { name: "More like this" })).toBeNull();
    });

    it("shows grey placeholders while the related books load", () => {
        show({}, { data: null, loading: true });
        const region = screen.getByRole("region", { name: "More like this" });
        expect(region.querySelectorAll("[aria-hidden=true].aspect-\\[2\\/3\\]")).toHaveLength(4);
    });
});