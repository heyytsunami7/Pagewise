// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup, within } from "@testing-library/react";
import TrustStrip from "./TrustStrip";
import { FREE_SHIPPING_THRESHOLD_PAISE } from "@/constants";

afterEach(cleanup);

describe("TrustStrip", () => {
    it("has the four promises", () => {
        render(<TrustStrip />);
        const items = within(screen.getByRole("region", { name: "Why shop here" })).getAllByRole("listitem");
        expect(items.map((item) => within(item).getByRole("heading").textContent)).toEqual([
            "Free shipping",
            "Easy returns",
            "Secure payments",
            "Free to read",
        ]);
    });

    it("quotes the real free-shipping threshold, not a made-up one", () => {
        expect(FREE_SHIPPING_THRESHOLD_PAISE).toBe(99900);
        render(<TrustStrip />);
        expect(screen.getByText("On orders over ₹999")).toBeTruthy();
    });

    it("quotes the real number of free-to-read books once the numbers arrive", () => {
        const { rerender } = render(<TrustStrip />);
        expect(screen.getByText("Books you can read online")).toBeTruthy();
        rerender(<TrustStrip stats={{ books: 250, categories: 10, freeToRead: 38 }} />);
        expect(screen.getByText("38 books you can read online")).toBeTruthy();
    });

    it("is a decorative-free list: every icon is hidden from screen readers", () => {
        const { container } = render(<TrustStrip />);
        const icons = container.querySelectorAll("svg");
        expect(icons).toHaveLength(4);
        for (const svg of icons) expect(svg.getAttribute("aria-hidden")).toBe("true");
    });
});