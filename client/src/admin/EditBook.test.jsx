// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";

// jsdom cannot run a data-router loader, so the page gets its book from here
const loaded = vi.hoisted(() => ({ book: null }));
vi.mock("react-router-dom", async () => ({ ...(await vi.importActual("react-router-dom")), useLoaderData: () => loaded.book }));
const api = vi.hoisted(() => ({ updateBook: vi.fn() }));
vi.mock("@/api/adminBooks", () => api);
const toasts = vi.hoisted(() => Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn() }));
vi.mock("react-hot-toast", () => ({ default: toasts }));
import EditBook from "./EditBook";

const book = {
    _id: "b1",
    title: "The Hobbit",
    authors: ["J. R. R. Tolkien"],
    description: "A hobbit goes on an adventure.",
    category: "Fantasy",
    coverUrl: "https://x.org/c.jpg",
    pricePaise: 44900,
    stock: 12,
    subjects: [],
    isbn: "9780261102217",
    isActive: true,
};

const show = () =>
    render(
        <MemoryRouter initialEntries={["/admin/books/b1/edit"]}>
            <Routes>
                <Route path="/admin/books/:id/edit" element={<EditBook />} />
                <Route path="/admin/books" element={<p>the book list</p>} />
            </Routes>
        </MemoryRouter>,
    );
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const save = () => fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

beforeEach(() => {
    loaded.book = book;
    api.updateBook.mockReset();
    toasts.mockReset();
    toasts.success.mockReset();
});
afterEach(cleanup);

describe("EditBook", () => {
    it("fills the form with the book and sets the tab title", () => {
        show();
        expect(screen.getByLabelText("Title").value).toBe("The Hobbit");
        expect(screen.getByLabelText("Price (₹)").value).toBe("449");
        expect(screen.getByLabelText("ISBN").value).toBe("9780261102217");
        expect(document.title).toBe("Edit The Hobbit | Pagewise");
    });

    it("sends only what changed, says so, and goes back to the list", async () => {
        api.updateBook.mockResolvedValue({});
        show();
        type("Price (₹)", "399");
        type("Stock", "3");
        save();
        await screen.findByText("the book list");
        expect(api.updateBook).toHaveBeenCalledWith("b1", { pricePaise: 39900, stock: 3 });
        expect(toasts.success).toHaveBeenCalledWith("Saved “The Hobbit”");
    });

    it("removes an optional field the admin emptied", async () => {
        api.updateBook.mockResolvedValue({});
        show();
        type("ISBN", "");
        save();
        await screen.findByText("the book list");
        expect(api.updateBook).toHaveBeenCalledWith("b1", { isbn: null });
    });

    it("does not call the server when nothing changed", async () => {
        show();
        save();
        await screen.findByText("the book list");
        expect(api.updateBook).not.toHaveBeenCalled();
        expect(toasts).toHaveBeenCalledWith("Nothing was changed");
    });

    it("stays on the form when the new values are not valid", () => {
        show();
        type("Title", "");
        save();
        expect(screen.getByText("Enter the title")).toBeTruthy();
        expect(api.updateBook).not.toHaveBeenCalled();
    });

    it("says when the book is archived", () => {
        loaded.book = { ...book, isActive: false };
        show();
        expect(screen.getByText(/Archived: hidden from the shop/)).toBeTruthy();
    });
});