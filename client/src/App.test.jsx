// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import App from "./App";
import { useCartStore } from "@/store/cartStore";

// The real auth store starts Firebase; the layout only needs to know who is logged in.
const auth = vi.hoisted(() => ({ user: null }));
vi.mock("@/store/authStore", () => ({
    useAuthStore: (select) => select({ user: auth.user, isAdmin: false, loading: false, logout: vi.fn() }),
}));
// a logged-in visitor's cart comes from the API
vi.mock("@/api/cart", () => ({ getCart: vi.fn() }));
import { getCart } from "@/api/cart";

beforeEach(() => {
    auth.user = null;
    useCartStore.getState().reset();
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
    it("shows the number of items in a logged-in visitor's cart on the navbar", async () => {
        auth.user = { uid: "u1" };
        getCart.mockResolvedValue({ items: [], totals: { itemCount: 3, subtotalPaise: 0, shippingPaise: 0, totalPaise: 0, freeShippingRemainingPaise: 0 } });
        show();
        expect(await screen.findByRole("button", { name: "Open cart, 3 items" })).toBeTruthy();
    });
    it("opens the cart drawer from the cart button", async () => {
        HTMLDialogElement.prototype.showModal = function showModal() {
            this.setAttribute("open", "");
        };
        show();
        fireEvent.click(screen.getByRole("button", { name: "Open cart" }));
        expect(await screen.findByRole("heading", { name: "Your cart" })).toBeTruthy();
    });
    it("has no cart badge when nobody is logged in (the cart is emptied)", () => {
        show();
        expect(screen.getByRole("button", { name: "Open cart" })).toBeTruthy();
    });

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

    it("starts with a skip link that leads to the page", () => {
        show();
        const link = screen.getByRole("link", { name: "Skip to content" });
        expect(link.getAttribute("href")).toBe("#main");
        expect(screen.getByRole("main").id).toBe("main");
        expect(document.body.querySelector("a")).toBe(link); // the first thing to tab to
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