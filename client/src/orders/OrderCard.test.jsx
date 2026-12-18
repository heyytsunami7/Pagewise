// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup, within } from "@testing-library/react";
import OrderCard from "./OrderCard";

afterEach(cleanup);

const order = (over = {}) => ({
    orderNumber: "BS-1A2B3C4D",
    status: "paid",
    createdAt: "2026-12-18T10:00:00.000Z",
    paidAt: "2026-12-18T10:02:00.000Z",
    shippingAddress: { name: "Asha Rao" },
    totals: { totalPaise: 64900 },
    items: [{ bookId: "b1", title: "Dune", qty: 2 }],
    ...over,
});

describe("OrderCard", () => {
    it("heads the card with the order number, the day, the status and the total", () => {
        render(<OrderCard order={order()} />);
        const card = screen.getByRole("article", { name: "Order BS-1A2B3C4D" });
        expect(within(card).getByRole("heading", { name: "Order BS-1A2B3C4D" })).toBeTruthy();
        expect(within(card).getByText("18 Dec 2026 · Paid · ₹649")).toBeTruthy();
    });

    it("shows the library card with the books under it", () => {
        render(<OrderCard order={order()} />);
        expect(screen.getByRole("region", { name: "Library card" })).toBeTruthy();
        expect(screen.getByText("Dune ×2")).toBeTruthy();
    });

    it("names the status in words", () => {
        render(<OrderCard order={order({ status: "shipped" })} />);
        expect(screen.getByText(/· Shipped ·/)).toBeTruthy();
        cleanup();
        render(<OrderCard order={order({ status: "delivered" })} />);
        expect(screen.getByText(/· Delivered ·/)).toBeTruthy();
    });
});