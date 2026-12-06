// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import TornEdge from "./TornEdge";

// jsdom has no layout, so the test decides where the tear "is" on screen.
let top;
beforeEach(() => {
    top = 800;
    vi.stubGlobal("innerHeight", 800);
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(() => ({ top, height: 84 }));
    // run animation frames right away, so the test needs no timers
    vi.stubGlobal("requestAnimationFrame", (fn) => {
        fn();
        return 1;
    });
    vi.stubGlobal("cancelAnimationFrame", () => { });
});

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

const show = () => render(<TornEdge side="bottom" layers={["peach", "paper"]} seed={5} />);
const opacity = (container) => container.querySelector("svg").style.getPropertyValue("--op");

describe("TornEdge", () => {
    it("is hidden from screen readers and draws one group per sheet", () => {
        const { container } = show();
        const svg = container.querySelector("svg");
        expect(svg.getAttribute("aria-hidden")).toBe("true");
        expect(svg.querySelectorAll("g")).toHaveLength(2);
        expect(svg.querySelectorAll("path")).toHaveLength(6);
    });

    it("sets how far it has opened as soon as it appears", () => {
        top = 400 - 42; // its middle is halfway up the window
        const { container } = show();
        expect(opacity(container)).toBe("0.5");
    });

    it("updates when the page scrolls", () => {
        const { container } = show();
        expect(opacity(container)).toBe("0"); // its middle is below the window, so it is still closed

        top = 200 - 42;
        window.dispatchEvent(new Event("scroll"));

        expect(opacity(container)).toBe("0.75");
    });

    it("stops listening after it is removed", () => {
        const { container, unmount } = show();
        const svg = container.querySelector("svg");
        expect(opacity(container)).toBe("0"); // its middle is below the window
        unmount();

        top = 0; // scrolled far enough that a live tear would now be almost fully open
        window.dispatchEvent(new Event("scroll"));

        expect(svg.style.getPropertyValue("--op")).toBe("0"); // unchanged: nothing is listening
    });
});