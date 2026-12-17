// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import ReceiptLine from "./ReceiptLine";

afterEach(cleanup);

const item = (over = {}) => ({
    bookId: "b1",
    qty: 2,
    unavailable: false,
    availableQty: 12,
    lineTotalPaise: 89800,
    book: { _id: "b1", title: "The Hobbit", authors: ["J. R. R. Tolkien", "Someone"], pricePaise: 44900, stock: 12 },
    ...over,
});
const show = (over, handlers = {}) => {
    const onSetQty = vi.fn();
    const onRemove = vi.fn();
    render(
        <ul>
            <ReceiptLine item={item(over)} onSetQty={onSetQty} onRemove={onRemove} {...handlers} />
        </ul>,
    );
    return { onSetQty, onRemove };
};

describe("ReceiptLine", () => {
    it("shows the title, the authors, the quantity and the line price", () => {
        show();
        // a book with no cover gets a drawn one that repeats the title, so look at the bold title line
        expect(screen.getByText("The Hobbit", { selector: "b" })).toBeTruthy();
        expect(screen.getByText("J. R. R. Tolkien, Someone", { selector: "small" })).toBeTruthy();
        expect(screen.getByText("2")).toBeTruthy();
        expect(screen.getByText("₹898")).toBeTruthy();
    });

    it("+ and − ask for one more or one fewer", () => {
        const { onSetQty } = show();
        fireEvent.click(screen.getByRole("button", { name: "Add one The Hobbit" }));
        expect(onSetQty).toHaveBeenCalledWith(expect.objectContaining({ bookId: "b1" }), 3);
        fireEvent.click(screen.getByRole("button", { name: "Remove one The Hobbit" }));
        expect(onSetQty).toHaveBeenLastCalledWith(expect.objectContaining({ bookId: "b1" }), 1);
    });

    it("− at one copy removes the book instead", () => {
        const { onSetQty, onRemove } = show({ qty: 1 });
        fireEvent.click(screen.getByRole("button", { name: "Remove one The Hobbit" }));
        expect(onRemove).toHaveBeenCalledTimes(1);
        expect(onSetQty).not.toHaveBeenCalled();
    });

    it("+ stops at 10 copies, or at what the shelf holds", () => {
        show({ qty: 10, availableQty: 50 });
        expect(screen.getByRole("button", { name: "Add one The Hobbit" }).disabled).toBe(true);
        cleanup();
        show({ qty: 4, availableQty: 4 });
        expect(screen.getByRole("button", { name: "Add one The Hobbit" }).disabled).toBe(true);
    });

    it("draws a placeholder when the book is gone, and offers Remove", () => {
        const { onRemove } = show({ book: null, unavailable: true, availableQty: 0, lineTotalPaise: 0 });
        expect(screen.getByText("A book that is no longer sold")).toBeTruthy();
        expect(screen.getByText("—")).toBeTruthy();
        fireEvent.click(screen.getByRole("button", { name: /^Remove / }));
        expect(onRemove).toHaveBeenCalledTimes(1);
    });
});