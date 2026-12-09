// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import BookCard from "./BookCard";

afterEach(cleanup);

const book = {
    _id: "65a1b2c3d4e5f60718293a4b",
    title: "The Hobbit",
    authors: ["J. R. R. Tolkien"],
    coverUrl: "https://covers.example.com/hobbit.jpg",
    pricePaise: 44900,
    stock: 12,
};

const show = (props) =>
    render(
        <MemoryRouter>
            <BookCard book={book} {...props} />
        </MemoryRouter>,
    );

describe("BookCard", () => {
    it("shows the title as a link to the book page, the author and the price", () => {
        show();
        expect(screen.getByRole("link", { name: "The Hobbit" }).getAttribute("href")).toBe("/book/65a1b2c3d4e5f60718293a4b");
        expect(screen.getByText("J. R. R. Tolkien")).toBeTruthy();
        // the visible price is the sticker (hidden from screen readers); the text copy is for them
        expect(screen.getAllByText("₹449")).toHaveLength(2);
    });

    it("does not make a screen reader hear the title twice", () => {
        show();
        expect(screen.getAllByRole("link")).toHaveLength(1);
        expect(screen.queryByRole("img")).toBeNull();
    });

    it("adds the book to the cart when Add to cart is clicked", () => {
        const onAdd = vi.fn();
        show({ onAdd });
        fireEvent.click(screen.getByRole("button", { name: "Add to cart" }));
        expect(onAdd).toHaveBeenCalledTimes(1);
        expect(onAdd).toHaveBeenCalledWith(book);
    });

    it("does not crash when no onAdd is given", () => {
        show();
        fireEvent.click(screen.getByRole("button", { name: "Add to cart" }));
    });

    it("shows a disabled Sold out button when there is no stock", () => {
        const onAdd = vi.fn();
        show({ book: { ...book, stock: 0 }, onAdd });
        const button = screen.getByRole("button", { name: "Sold out" });
        expect(button.disabled).toBe(true);
        fireEvent.click(button);
        expect(onAdd).not.toHaveBeenCalled();
    });

    it("still lets a book with only a few copies left be added", () => {
        show({ book: { ...book, stock: 2 } });
        expect(screen.getByRole("button", { name: "Add to cart" }).disabled).toBe(false);
    });

    it("uses a different washi tape for each card in a row of three", () => {
        const tape = (index) => {
            const { container } = show({ index });
            const classes = container.querySelector(".washi").className;
            cleanup();
            return classes;
        };
        expect(tape(0)).toBe("washi");
        expect(tape(1)).toBe("washi washi-2");
        expect(tape(2)).toBe("washi washi-3");
        expect(tape(3)).toBe("washi");
    });

    it("draws a generated cover for a book without a picture", () => {
        show({ book: { ...book, coverUrl: undefined } });
        // the cover's own title text is aria-hidden, so the only title a reader gets is the link
        expect(screen.getAllByText("The Hobbit")).toHaveLength(2);
        expect(screen.getAllByRole("link")).toHaveLength(1);
    });
});