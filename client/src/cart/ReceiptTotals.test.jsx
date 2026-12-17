// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import ReceiptTotals from "./ReceiptTotals";

afterEach(cleanup);

const totals = (over) => ({
    itemCount: 2,
    subtotalPaise: 50000,
    shippingPaise: 4900,
    totalPaise: 54900,
    freeShippingRemainingPaise: 49900,
    ...over,
});
const show = (over) => render(<ReceiptTotals totals={totals(over)} />);
const row = (name) => screen.getByText(name).parentElement.textContent;

describe("ReceiptTotals", () => {
    it("shows the subtotal, the shipping fee and the total the server worked out", () => {
        show();
        expect(row("Subtotal")).toBe("Subtotal₹500");
        expect(row("Shipping")).toBe("Shipping₹49");
        expect(row("Total")).toBe("Total₹549");
    });

    it("shows how far the cart is from free shipping, as a bar and in words", () => {
        show();
        const bar = screen.getByRole("img", { name: "50% of the way to free shipping" });
        expect(bar.firstElementChild.style.width).toBe("50%");
        expect(screen.getByText("Add ₹499 more for free shipping")).toBeTruthy();
        expect(screen.queryByText("Free shipping applied ✓")).toBeNull();
    });

    it("says Free and 'Free shipping applied' once the subtotal reaches the threshold", () => {
        show({ subtotalPaise: 99900, shippingPaise: 0, totalPaise: 99900, freeShippingRemainingPaise: 0 });
        expect(row("Shipping")).toBe("ShippingFree");
        expect(row("Total")).toBe("Total₹999");
        expect(screen.getByText("Free shipping applied ✓")).toBeTruthy();
        expect(screen.queryByRole("img")).toBeNull();
        expect(screen.queryByText(/more for free shipping/)).toBeNull();
    });

    it("never fills the bar past the end", () => {
        show({ subtotalPaise: 250000, shippingPaise: 0, totalPaise: 250000, freeShippingRemainingPaise: 0 });
        expect(screen.queryByRole("img")).toBeNull();
    });

    it("rounds the bar to a whole percent", () => {
        show({ subtotalPaise: 33333, freeShippingRemainingPaise: 66567 });
        expect(screen.getByRole("img", { name: "33% of the way to free shipping" })).toBeTruthy();
    });

    it("says nothing about shipping when nothing in the cart can be bought", () => {
        show({ itemCount: 0, subtotalPaise: 0, shippingPaise: 0, totalPaise: 0, freeShippingRemainingPaise: 0 });
        expect(row("Total")).toBe("Total₹0");
        expect(screen.queryByText(/free shipping/i)).toBeNull();
        expect(screen.queryByRole("img")).toBeNull();
    });
});