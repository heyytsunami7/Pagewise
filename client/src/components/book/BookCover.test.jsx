// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import BookCover from "./BookCover";

afterEach(cleanup);

const book = {
    _id: "65a1b2c3d4e5f60718293a4b",
    title: "The Hobbit",
    authors: ["J. R. R. Tolkien", "Someone Else"],
    coverUrl: "https://covers.example.com/hobbit.jpg",
};

describe("BookCover", () => {
    it("shows the real cover picture, with the title as its alt text", () => {
        render(<BookCover book={book} />);
        const img = screen.getByRole("img", { name: "The Hobbit" });
        expect(img.getAttribute("src")).toBe(book.coverUrl);
    });

    it("draws a generated cover with the title and authors when the book has no picture", () => {
        render(<BookCover book={{ ...book, coverUrl: undefined }} />);
        expect(screen.queryByRole("img")).toBeNull();
        expect(screen.getByText("The Hobbit")).toBeTruthy();
        expect(screen.getByText("J. R. R. Tolkien, Someone Else")).toBeTruthy();
    });

    it("swaps a picture that fails to load for the generated cover", () => {
        const { container } = render(<BookCover book={book} />);
        fireEvent.error(screen.getByRole("img"));
        expect(container.querySelector("img")).toBeNull();
        expect(container.querySelector("svg")).not.toBeNull();
        expect(screen.getByText("The Hobbit")).toBeTruthy();
    });

    it("tries the picture again when the book gets a new coverUrl", () => {
        const { rerender, container } = render(<BookCover book={book} />);
        fireEvent.error(screen.getByRole("img"));
        rerender(<BookCover book={{ ...book, coverUrl: "https://covers.example.com/new.jpg" }} />);
        expect(container.querySelector("img").getAttribute("src")).toBe("https://covers.example.com/new.jpg");
    });

    it("gives the same generated cover for the same book every time", () => {
        const noPic = { ...book, coverUrl: "" };
        const first = render(<BookCover book={noPic} />).container.innerHTML;
        cleanup();
        expect(render(<BookCover book={noPic} />).container.innerHTML).toBe(first);
    });

    it("hides a decorative cover from screen readers", () => {
        const { container, rerender } = render(<BookCover book={book} decorative />);
        expect(container.querySelector("img").getAttribute("alt")).toBe("");
        rerender(<BookCover book={{ ...book, coverUrl: "" }} decorative />);
        expect(container.firstChild.getAttribute("aria-hidden")).toBe("true");
    });

    it("greys out a sold-out cover", () => {
        const { container } = render(<BookCover book={book} soldOut />);
        expect(container.querySelector("img").className).toContain("grayscale");
    });
});