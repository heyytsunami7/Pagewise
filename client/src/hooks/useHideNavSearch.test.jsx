// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, cleanup, act } from "@testing-library/react";
import { useRef } from "react";
import { useHideNavSearch } from "./useHideNavSearch";

// jsdom has no IntersectionObserver, so the test plays its part.
const observers = [];
class FakeObserver {
    constructor(callback, options) {
        this.callback = callback;
        this.options = options;
        this.disconnected = false;
        observers.push(this);
    }
    observe(element) {
        this.element = element;
    }
    disconnect() {
        this.disconnected = true;
    }
    see(isIntersecting) {
        act(() => this.callback([{ isIntersecting }]));
    }
}

function Bar() {
    const ref = useRef(null);
    useHideNavSearch(ref);
    return <form ref={ref}>big search</form>;
}

beforeEach(() => {
    observers.length = 0;
    vi.stubGlobal("IntersectionObserver", FakeObserver);
});
afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    document.documentElement.className = "";
});

describe("useHideNavSearch", () => {
    it("watches the bar from just under the navbar", () => {
        const { container } = render(<Bar />);
        expect(observers).toHaveLength(1);
        expect(observers[0].element).toBe(container.querySelector("form"));
        expect(observers[0].options.rootMargin).toBe("-70px 0px 0px 0px");
    });

    it("puts hs-on on the page while the bar is in view, and takes it off when it scrolls away", () => {
        render(<Bar />);
        observers[0].see(true);
        expect(document.documentElement.classList.contains("hs-on")).toBe(true);
        observers[0].see(false);
        expect(document.documentElement.classList.contains("hs-on")).toBe(false);
    });

    it("leaves other classes on the page alone", () => {
        document.documentElement.classList.add("theme-anim");
        render(<Bar />);
        observers[0].see(true);
        observers[0].see(false);
        expect(document.documentElement.classList.contains("theme-anim")).toBe(true);
    });

    it("stops watching and clears hs-on when the bar leaves the page", () => {
        const { unmount } = render(<Bar />);
        observers[0].see(true);
        unmount();
        expect(observers[0].disconnected).toBe(true);
        expect(document.documentElement.classList.contains("hs-on")).toBe(false);
    });

    it("does nothing, and does not crash, without IntersectionObserver", () => {
        vi.stubGlobal("IntersectionObserver", undefined);
        render(<Bar />);
        expect(observers).toHaveLength(0);
        expect(document.documentElement.classList.contains("hs-on")).toBe(false);
    });
});