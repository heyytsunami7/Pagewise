// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";

const api = vi.hoisted(() => ({ createBook: vi.fn() }));
vi.mock("@/api/adminBooks", () => api);
const toasts = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("react-hot-toast", () => ({ default: toasts }));
import AddBook from "./AddBook";

const show = () =>
    render(
        <MemoryRouter initialEntries={["/admin/books/new"]}>
            <Routes>
                <Route path="/admin/books/new" element={<AddBook />} />
                <Route path="/admin/books" element={<p>the book list</p>} />
            </Routes>
        </MemoryRouter>,
    );
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

beforeEach(() => {
    api.createBook.mockReset();
    toasts.success.mockReset();
});
afterEach(cleanup);

describe("AddBook", () => {
    it("has a heading, a way back, and sets the tab title", () => {
        show();
        expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Add a book");
        expect(screen.getByRole("link", { name: /All books/ }).getAttribute("href")).toBe("/admin/books");
        expect(document.title).toBe("Add a book | Pagewise");
    });

    it("creates the book, says so, and goes back to the list", async () => {
        api.createBook.mockResolvedValue({ _id: "b1", title: "The Hobbit" });
        show();
        type("Title", "The Hobbit");
        type("Authors", "J. R. R. Tolkien");
        type("Category", "Fantasy");
        type("Description", "A hobbit goes on an adventure.");
        type("Price (₹)", "449");
        type("Stock", "12");
        type("Cover link", "https://covers.openlibrary.org/b/id/1-L.jpg");
        fireEvent.click(screen.getByRole("button", { name: "Add book" }));
        await screen.findByText("the book list");
        expect(api.createBook).toHaveBeenCalledWith(expect.objectContaining({ title: "The Hobbit", pricePaise: 44900, stock: 12 }));
        expect(toasts.success).toHaveBeenCalledWith("Added “The Hobbit”");
    });

    it("stays on the form when the book is not valid, and sends nothing", () => {
        show();
        fireEvent.click(screen.getByRole("button", { name: "Add book" }));
        expect(api.createBook).not.toHaveBeenCalled();
        expect(screen.queryByText("the book list")).toBeNull();
    });
});