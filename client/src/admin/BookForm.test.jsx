// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

const toasts = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("react-hot-toast", () => ({ default: toasts }));
import BookForm from "./BookForm";
import { EMPTY_BOOK_FORM } from "@/schemas/book";

let onSubmit;
const show = (initial = EMPTY_BOOK_FORM) =>
    render(
        <MemoryRouter>
            <BookForm initial={initial} submitLabel="Add book" onSubmit={onSubmit} />
        </MemoryRouter>,
    );
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const fillRequired = () => {
    type("Title", "The Hobbit");
    type("Authors", "J. R. R. Tolkien");
    type("Category", "Fantasy");
    type("Description", "A hobbit goes on an adventure.");
    type("Price (₹)", "449");
    type("Stock", "12");
    type("Cover link", "https://covers.openlibrary.org/b/id/1-L.jpg");
};
const submit = () => fireEvent.click(screen.getByRole("button", { name: /Add book|Saving/ }));

beforeEach(() => {
    onSubmit = vi.fn().mockResolvedValue(undefined);
    toasts.error.mockReset();
});
afterEach(cleanup);

describe("BookForm", () => {
    it("has a labelled box for every field, and a Cancel link to the list", () => {
        show();
        for (const label of ["Title", "Authors", "Category", "Description", "Price (₹)", "Stock", "Cover link", "Subjects", "Free-read link", "Web link", "ISBN", "Pages", "Year"]) {
            expect(screen.getByLabelText(label)).toBeTruthy();
        }
        expect(screen.getByRole("checkbox", { name: /Feature this book/ })).toBeTruthy();
        expect(screen.getByRole("link", { name: "Cancel" }).getAttribute("href")).toBe("/admin/books");
    });

    it("starts from the values it is given", () => {
        show({ ...EMPTY_BOOK_FORM, title: "Already here", isFeatured: true });
        expect(screen.getByLabelText("Title").value).toBe("Already here");
        expect(screen.getByRole("checkbox").checked).toBe(true);
    });

    it("does not send an empty form, lists what is missing, and focuses the first box", () => {
        show();
        submit();
        expect(onSubmit).not.toHaveBeenCalled();
        expect(screen.getByText("Enter the title")).toBeTruthy();
        expect(screen.getByText("Choose a category")).toBeTruthy();
        expect(screen.getByLabelText("Title").getAttribute("aria-invalid")).toBe("true");
        expect(document.activeElement).toBe(screen.getByLabelText("Title"));
    });

    it("clears a box's message as soon as the admin types in it", () => {
        show();
        submit();
        expect(screen.getByText("Enter the title")).toBeTruthy();
        type("Title", "T");
        expect(screen.queryByText("Enter the title")).toBeNull();
        expect(screen.getByLabelText("Title").getAttribute("aria-invalid")).toBe("false");
    });

    it("sends the API-ready body: rupees as paise, authors as a list, empty optional boxes left out", async () => {
        show();
        fillRequired();
        fireEvent.click(screen.getByRole("checkbox"));
        submit();
        await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
        expect(onSubmit.mock.calls[0][0]).toEqual({
            title: "The Hobbit",
            authors: ["J. R. R. Tolkien"],
            description: "A hobbit goes on an adventure.",
            category: "Fantasy",
            coverUrl: "https://covers.openlibrary.org/b/id/1-L.jpg",
            pricePaise: 44900,
            stock: 12,
            subjects: [],
            isFeatured: true,
        });
    });

    it("locks the button while saving, so a book is not added twice", async () => {
        let finish;
        onSubmit.mockReturnValue(new Promise((resolve) => (finish = resolve)));
        show();
        fillRequired();
        submit();
        await waitFor(() => expect(screen.getByRole("button", { name: "Saving…" }).disabled).toBe(true));
        submit();
        expect(onSubmit).toHaveBeenCalledTimes(1);
        finish();
    });

    it("puts a taken ISBN under the ISBN box and lets the admin try again", async () => {
        onSubmit.mockRejectedValueOnce({ status: 409, details: { field: "isbn" }, message: "Conflict" });
        show();
        fillRequired();
        type("ISBN", "9780261102217");
        submit();
        expect(await screen.findByText("Another book already has this ISBN")).toBeTruthy();
        expect(document.activeElement).toBe(screen.getByLabelText("ISBN"));
        expect(toasts.error).not.toHaveBeenCalled();
        expect(screen.getByRole("button", { name: "Add book" }).disabled).toBe(false);
    });

    it("puts the server's field messages under their boxes, the price included", async () => {
        onSubmit.mockRejectedValueOnce({ status: 400, details: [{ path: "pricePaise", message: "Too small" }], message: "Invalid request" });
        show();
        fillRequired();
        submit();
        expect(await screen.findByText("Too small")).toBeTruthy();
        expect(screen.getByLabelText("Price (₹)").getAttribute("aria-invalid")).toBe("true");
    });

    it("shows any other failure as a toast, and keeps what was typed", async () => {
        onSubmit.mockRejectedValueOnce(new Error("No connection"));
        show();
        fillRequired();
        submit();
        await waitFor(() => expect(toasts.error).toHaveBeenCalledWith("No connection"));
        expect(screen.getByLabelText("Title").value).toBe("The Hobbit");
        expect(screen.getByRole("button", { name: "Add book" }).disabled).toBe(false);
    });
});