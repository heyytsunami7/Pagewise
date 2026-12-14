// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import App from "./App";

// The real auth store starts Firebase; the layout only needs a logged-out visitor.
vi.mock("@/store/authStore", () => ({
    useAuthStore: (select) => select({ user: null, isAdmin: false, loading: false, logout: vi.fn() }),
}));

beforeEach(() => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    window.scrollTo = vi.fn(); // the page scroll manager moves the page when a route opens
});
afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

const show = () =>
    render(
        <MemoryRouter initialEntries={["/shop"]}>
            <Routes>
                <Route element={<App />}>
                    <Route path="/shop" element={<h1>The shop page</h1>} />
                </Route>
            </Routes>
        </MemoryRouter>,
    );

describe("App layout", () => {
    it("puts the page between the navbar and the footer", () => {
        show();
        const banner = screen.getByRole("banner");
        const main = screen.getByRole("main");
        const footer = screen.getByRole("contentinfo");
        expect(main.textContent).toBe("The shop page");
        // DOM order: header, then main, then footer
        expect(banner.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(main.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it("has the shelf of spines between the page and the footer", () => {
        const { container } = show();
        const shelf = container.querySelector(".plank").parentElement;
        expect(screen.getByRole("main").compareDocumentPosition(shelf) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(shelf.compareDocumentPosition(screen.getByRole("contentinfo")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(shelf.querySelectorAll("i")).toHaveLength(72);
    });

    it("has the bookmark", () => {
        show();
        expect(screen.getByRole("button", { name: /^Back to top/ })).toBeTruthy();
    });

    it("puts the page at the top when it opens", () => {
        show();
        expect(window.scrollTo).toHaveBeenCalledWith({ top: 0 });
    });
});