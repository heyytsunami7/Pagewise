// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, act } from "@testing-library/react";
import Bookmark from "./Bookmark";

// jsdom has no layout, so the test decides how tall the page, the window and the ribbon are.
const page = { scrollY: 0, scrollHeight: 3000, innerHeight: 1000, ribbonHeight: 878, calm: true };

beforeEach(() => {
    Object.assign(page, { scrollY: 0, scrollHeight: 3000, innerHeight: 1000, ribbonHeight: 878, calm: true });
    vi.stubGlobal("matchMedia", () => ({ matches: page.calm }));
    vi.stubGlobal("scrollY", 0);
    vi.stubGlobal("innerHeight", 1000);
    vi.spyOn(document.documentElement, "scrollHeight", "get").mockImplementation(() => page.scrollHeight);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(() => page.ribbonHeight);
    window.scrollTo = vi.fn();
});

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

const scrollTo = (y) =>
    act(() => {
        vi.stubGlobal("scrollY", y);
        window.dispatchEvent(new Event("scroll"));
    });

describe("Bookmark", () => {
    it("shows only its 34px tip at the top of the page", () => {
        render(<Bookmark />);
        expect(screen.getByRole("button").style.transform).toBe("translateY(-844px)");
        expect(screen.getByRole("button", { name: "Back to top. 0% of the page read" })).toBeTruthy();
    });

    it("slides down as the reader scrolls, and is fully out at the end of the page", () => {
        render(<Bookmark />);
        scrollTo(1000);
        expect(screen.getByRole("button").style.transform).toBe("translateY(-422px)");
        expect(screen.getByRole("button", { name: "Back to top. 50% of the page read" })).toBeTruthy();
        scrollTo(2000);
        expect(screen.getByRole("button").style.transform).toBe("translateY(0px)");
        expect(screen.getByRole("button", { name: "Back to top. 100% of the page read" })).toBeTruthy();
    });

    it("scrolls to the top when clicked, jumping instead of gliding for reduced motion", () => {
        render(<Bookmark />);
        fireEvent.click(screen.getByRole("button"));
        expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "auto" });
        page.calm = false;
        fireEvent.click(screen.getByRole("button"));
        expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: "smooth" });
    });

    it("eases towards the reader's place instead of jumping, unless reduced motion is asked for", () => {
        page.calm = false;
        const frames = [];
        vi.stubGlobal("requestAnimationFrame", (fn) => frames.push(fn));
        vi.stubGlobal("cancelAnimationFrame", () => { });
        render(<Bookmark />);
        scrollTo(2000);
        act(() => frames.shift()());
        // one frame moves it 14% of the way from the top towards the end: -844 * (1 - .14)
        expect(screen.getByRole("button").style.transform).toBe("translateY(-725.84px)");
    });

    it("stops listening when it is removed", () => {
        const remove = vi.spyOn(window, "removeEventListener");
        render(<Bookmark />);
        cleanup();
        expect(remove).toHaveBeenCalledWith("scroll", expect.any(Function));
        expect(remove).toHaveBeenCalledWith("resize", expect.any(Function));
    });
});