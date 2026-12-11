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
        // once under the card, once on the back of the flip card
        expect(screen.getAllByText("J. R. R. Tolkien")).toHaveLength(2);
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
        // the title is on the cover, on the back of the flip card and in the link; only the link is not aria-hidden
        expect(screen.getAllByText("The Hobbit")).toHaveLength(3);
        expect(screen.getAllByRole("link")).toHaveLength(1);
    });

    it("puts a rank ribbon on a best seller", () => {
        show({ rank: 3 });
        expect(screen.getByRole("img", { name: "Rank 3" }).textContent).toBe("3");
    });

    it("has no ribbon without a rank", () => {
        show();
        expect(screen.queryByRole("img")).toBeNull();
    });

    it("stamps New and Staff pick on a book in stock", () => {
        const { container } = show({ isNew: true, staffPick: true });
        const stamps = [...container.querySelectorAll(".rstamp")].map((s) => s.textContent);
        expect(stamps).toEqual(["New", "Staff pick"]);
    });

    it("stamps only Sold out on a sold-out book, whatever else is asked for", () => {
        const { container } = show({ book: { ...book, stock: 0 }, isNew: true, staffPick: true });
        expect([...container.querySelectorAll(".rstamp")].map((s) => s.textContent)).toEqual(["Sold out"]);
    });

    it("puts the blurb and author on the back of the flip card", () => {
        const { container } = show({ book: { ...book, description: "A hobbit goes on a journey.", rating: 4.5 } });
        expect(screen.getByText("A hobbit goes on a journey.")).toBeTruthy();
        expect(screen.getByText("★ 4.5")).toBeTruthy();
        // the whole cover link is hidden from screen readers, so the back face is not read as a second description
        expect(container.querySelector("a[aria-hidden]").textContent).toContain("A hobbit goes on a journey.");
    });

    it("shows no rating line when the book has no rating", () => {
        show();
        expect(screen.queryByText(/★/)).toBeNull();
    });

    it("cuts the dog-ear in the colour of the section behind the card", () => {
        const fold = (surface) => {
            const { container } = show({ surface });
            const classes = container.querySelector("a[aria-hidden]").className;
            cleanup();
            return classes;
        };
        expect(fold("page")).toContain("dogear");
        expect(fold("page")).not.toContain("cutbg");
        expect(fold("tint")).toContain("cutbg-tint");
        expect(fold("dark")).toContain("cutbg-foot");
    });
});