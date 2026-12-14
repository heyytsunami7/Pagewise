// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, cleanup, act } from "@testing-library/react";
import { MemoryRouter, Link, Routes, Route } from "react-router-dom";
import ScrollManager from "./ScrollManager";

let calm;
beforeEach(() => {
    vi.useFakeTimers();
    calm = false;
    window.scrollTo = vi.fn();
    vi.stubGlobal("matchMedia", () => ({ matches: calm }));
    Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
    cleanup();
    document.querySelectorAll("section#late").forEach((section) => section.remove());
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

const show = (entry, extra = null) =>
    render(
        <MemoryRouter initialEntries={[entry]}>
            <ScrollManager />
            <Routes>
                <Route path="*" element={<div id="best">Best sellers{extra}</div>} />
            </Routes>
        </MemoryRouter>,
    );

describe("ScrollManager", () => {
    it("starts a page without a hash at the top", () => {
        show("/shop");
        expect(window.scrollTo).toHaveBeenCalledWith({ top: 0 });
        expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
    });

    it("glides to the section named in the hash", () => {
        show("/#best");
        expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth" });
        expect(window.scrollTo).not.toHaveBeenCalled();
    });

    it("jumps instead of gliding for people who prefer less motion", () => {
        calm = true;
        show("/#best");
        expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({ behavior: "auto" });
    });

    it("keeps looking for a section that has not been drawn yet, then gives up quietly", () => {
        show("/#late");
        expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
        act(() => {
            const late = document.createElement("section");
            late.id = "late";
            document.body.appendChild(late);
            vi.advanceTimersByTime(300);
        });
        expect(Element.prototype.scrollIntoView).toHaveBeenCalledTimes(1);
        cleanup();
        Element.prototype.scrollIntoView.mockClear();
        show("/#never");
        act(() => vi.advanceTimersByTime(5000));
        expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
    });

    it("scrolls again when the visitor follows a link to another page or section", () => {
        const { getByText } = render(
            <MemoryRouter initialEntries={["/"]}>
                <ScrollManager />
                <Link to="/shop">to the shop</Link>
                <Link to="/#best">to best</Link>
                <div id="best" />
            </MemoryRouter>,
        );
        window.scrollTo.mockClear();
        act(() => getByText("to the shop").click());
        expect(window.scrollTo).toHaveBeenCalledWith({ top: 0 });
        act(() => getByText("to best").click());
        expect(Element.prototype.scrollIntoView).toHaveBeenCalledTimes(1);
    });

    it("stops looking when the page is left", () => {
        const { unmount } = show("/#late");
        unmount();
        act(() => {
            const late = document.createElement("section");
            late.id = "late";
            document.body.appendChild(late);
            vi.advanceTimersByTime(1000);
        });
        expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
    });
});