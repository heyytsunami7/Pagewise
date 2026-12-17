// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import Barcode from "./Barcode";
import { barcodeBars } from "@/utils/barcode";

afterEach(cleanup);

describe("Barcode", () => {
    it("prints the code in two groups of four under the bars", () => {
        render(<Barcode code="20261017" />);
        expect(screen.getByText("2026 1017")).toBeTruthy();
    });

    it("draws one rect per bar and hides the drawing from screen readers", () => {
        const { container } = render(<Barcode code="20261017" />);
        const svg = container.querySelector("svg");
        expect(svg.getAttribute("aria-hidden")).toBe("true");
        expect(svg.querySelectorAll("rect")).toHaveLength(barcodeBars("20261017").bars.length);
        expect(svg.getAttribute("viewBox")).toBe(`0 0 ${barcodeBars("20261017").width} 40`);
    });

    it("takes its height from className", () => {
        const { container } = render(<Barcode code="20261017" className="h-[34px]" />);
        expect(container.querySelector("svg").getAttribute("class")).toContain("h-[34px]");
    });
});