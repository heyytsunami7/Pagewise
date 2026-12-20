// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import RevenueChart from "./RevenueChart";

afterEach(cleanup);

const days = [
    { date: "2026-12-17", revenuePaise: 0, orders: 0 },
    { date: "2026-12-18", revenuePaise: 10000, orders: 1 },
    { date: "2026-12-19", revenuePaise: 30000, orders: 2 },
];

describe("RevenueChart", () => {
    it("describes the whole chart in one sentence", () => {
        render(<RevenueChart daily={days} />);
        expect(screen.getByRole("img", { name: "Revenue per day, 17 Dec to 19 Dec: ₹400 in all" })).toBeTruthy();
    });

    it("draws a bar a day, each with a tooltip", () => {
        const { container } = render(<RevenueChart daily={days} />);
        const bars = [...container.querySelectorAll("rect")];
        expect(bars.map((bar) => bar.querySelector("title").textContent)).toEqual([
            "17 Dec: ₹0, 0 orders",
            "18 Dec: ₹100, 1 order",
            "19 Dec: ₹300, 2 orders",
        ]);
    });

    it("scales the bars to the best day, and keeps empty days as a thin line", () => {
        const { container } = render(<RevenueChart daily={days} />);
        const heights = [...container.querySelectorAll("rect")].map((bar) => Number(bar.getAttribute("height")));
        expect(heights[2]).toBe(140);
        expect(heights[1]).toBeCloseTo(140 / 3);
        expect(heights[0]).toBe(2);
    });

    it("names the first and last day and the tallest day", () => {
        render(<RevenueChart daily={days} />);
        expect(screen.getByText("17 Dec")).toBeTruthy();
        expect(screen.getByText("19 Dec")).toBeTruthy();
        expect(screen.getByText("Tallest day: ₹300")).toBeTruthy();
    });

    it("copes with no sales at all", () => {
        render(<RevenueChart daily={days.map((day) => ({ ...day, revenuePaise: 0, orders: 0 }))} />);
        expect(screen.getByText("Tallest day: ₹0")).toBeTruthy();
    });
});