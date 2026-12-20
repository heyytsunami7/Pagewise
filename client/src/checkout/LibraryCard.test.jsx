// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup, within } from "@testing-library/react";
import LibraryCard from "./LibraryCard";

afterEach(cleanup);

const order = (over = {}) => ({
    orderNumber: "BS-1A2B3C4D",
    status: "paid",
    paidAt: "2026-12-18T10:00:00.000Z",
    shippingAddress: { name: "Asha Rao" },
    items: [
        { bookId: "b1", title: "Dune", qty: 1 },
        { bookId: "b2", title: "Emma", qty: 3 },
    ],
    ...over,
});
const show = (o) => render(<LibraryCard order={o ?? order()} />);

describe("LibraryCard", () => {
    it("is a card with a number made from the order number, PAGEWISE and the shopper's name", () => {
        show();
        const card = screen.getByRole("region", { name: "Library card" });
        // 0x3C4D = 15437; 15437 % 9000 + 1000 = 7437
        expect(within(card).getByText("CARD NO. 7437")).toBeTruthy();
        expect(within(card).getByText("LIBRARY CARD")).toBeTruthy();
        expect(within(card).getByText("NAME: Asha Rao")).toBeTruthy();
        expect(within(card).getByText("DELIVERY BY")).toBeTruthy();
    });

    it("always shows the same number for the same order", () => {
        show();
        cleanup();
        show();
        expect(screen.getByText("CARD NO. 7437")).toBeTruthy();
    });

    it("has one line per book, with copies when there are several", () => {
        show();
        expect(screen.getByText("Dune")).toBeTruthy();
        expect(screen.getByText("Emma ×3")).toBeTruthy();
    });

    it("stamps each book with a date 2 to 4 days after paying, in capitals, cycling through 2, 3, 4", () => {
        show(order({ items: ["A", "B", "C", "D"].map((title, i) => ({ bookId: `b${i}`, title, qty: 1 })) }));
        const stamps = screen.getAllByText(/^\d{2} [A-Z]{3}$/);
        expect(stamps.map((el) => el.textContent)).toEqual(["20 DEC", "21 DEC", "22 DEC", "20 DEC"]);
        expect(stamps[0].style.transform).toBe("rotate(-4deg)");
        expect(stamps[1].style.transform).toBe("rotate(3deg)");
    });

    it("pads to six lines with empty ones, and grows when there are more books", () => {
        const { container, unmount } = show();
        expect(container.querySelectorAll("li")).toHaveLength(6);
        unmount();
        const many = Array.from({ length: 8 }, (_, i) => ({ bookId: `b${i}`, title: `Book ${i}`, qty: 1 }));
        const { container: big } = show(order({ items: many }));
        expect(big.querySelectorAll("li")).toHaveLength(8);
    });

    it("says the order is placed, and that nothing will ship", () => {
        show();
        expect(screen.getByText("Order placed. This is a demo store, so nothing will ship.")).toBeTruthy();
    });

    it("says the order is on its way once shipped, and delivered once delivered", () => {
        show(order({ status: "shipped" }));
        expect(screen.getByText("Shipped. It is on its way to you.")).toBeTruthy();
        cleanup();
        show(order({ status: "delivered" }));
        expect(screen.getByText("Delivered. Happy reading!")).toBeTruthy();
        expect(screen.queryByText(/demo store/)).toBeNull();
    });

    it("falls back to a blank name line when the order has no address", () => {
        show(order({ shippingAddress: undefined }));
        expect(screen.getByText("NAME: ______________")).toBeTruthy();
    });
});