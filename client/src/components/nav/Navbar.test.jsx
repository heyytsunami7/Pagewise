// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import Navbar from "./Navbar";
// what the search box suggests; the tests decide
const found = vi.hoisted(() => ({ list: [] }));
vi.mock("@/hooks/useSuggestions", () => ({ useSuggestions: () => found.list }));
const HAMLET = { _id: "65a1b2c3d4e5f60718293a01", title: "Hamlet" };
// The real auth store starts Firebase; the navbar only reads these four things from it.
const auth = vi.hoisted(() => ({ state: {} }));
vi.mock("@/store/authStore", () => ({ useAuthStore: (select) => select(auth.state) }));
vi.mock("react-hot-toast", () => ({ default: { success: vi.fn(), error: vi.fn() } }));

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

function Where() {
    const { pathname, search } = useLocation();
    return <p data-testid="where">{pathname + search}</p>;
}

const show = ({ state = {}, url = "/", ...props } = {}) => {
    auth.state = { user: null, isAdmin: false, loading: false, logout: vi.fn(() => Promise.resolve()), ...state };
    return render(
        <MemoryRouter initialEntries={[url]}>
            <Navbar {...props} />
            <Routes>
                <Route path="*" element={<Where />} />
            </Routes>
        </MemoryRouter>,
    );
};

describe("Navbar", () => {
    it("has the logo as a link home and the main menu", () => {
        show();
        expect(screen.getByRole("link", { name: "Pagewise home" }).getAttribute("href")).toBe("/");
        const menu = screen.getByRole("navigation", { name: "Main" });
        expect([...menu.querySelectorAll("a")].map((a) => a.getAttribute("href"))).toEqual([
            "/shop",
            "/#trending",
            "/#categories",
            "/#new",
            "/#best",
        ]);
    });

    it("has both logos, one for each theme, with no alt text", () => {
        const { container } = show();
        const logos = container.querySelectorAll("header img");
        expect(logos).toHaveLength(2);
        for (const logo of logos) expect(logo.getAttribute("alt")).toBe("");
    });

    it("searches the shop for what was typed", () => {
        show();
        fireEvent.change(screen.getByRole("combobox"), { target: { value: "jane austen & co" } });
        fireEvent.submit(screen.getByRole("search"));
        expect(screen.getByTestId("where").textContent).toBe("/shop?q=jane%20austen%20%26%20co");
    });

    it("goes to the plain shop for an empty search", () => {
        show({ url: "/about" });
        fireEvent.submit(screen.getByRole("search"));
        expect(screen.getByTestId("where").textContent).toBe("/shop");
    });

    it("fills the search box from the page's own ?q=", () => {
        show({ url: "/shop?q=dracula" });
        expect(screen.getByRole("combobox").value).toBe("dracula");
    });

    it("passes the cart count and click through", () => {
        const onCartClick = vi.fn();
        show({ cartCount: 2, onCartClick });
        fireEvent.click(screen.getByRole("button", { name: "Open cart, 2 items" }));
        expect(onCartClick).toHaveBeenCalledTimes(1);
    });

    it("offers Log in when logged out, and nothing while the login is still being checked", () => {
        show();
        expect(screen.getByRole("link", { name: "Log in" })).toBeTruthy();
        cleanup();
        show({ state: { loading: true } });
        expect(screen.queryByRole("link", { name: "Log in" })).toBeNull();
    });

    it("logs out from the account menu and says so", async () => {
        const logout = vi.fn(() => Promise.resolve());
        show({ state: { user: { uid: "u1", displayName: "Kim" }, logout } });
        fireEvent.click(screen.getByRole("button", { name: "Account: Kim" }));
        fireEvent.click(screen.getByText("Log out"));
        expect(logout).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Logged out"));
    });

    it("says so when logging out fails", async () => {
        const logout = vi.fn(() => Promise.reject(new Error("offline")));
        show({ state: { user: { uid: "u1", displayName: "Kim" }, logout } });
        fireEvent.click(screen.getByRole("button", { name: "Account: Kim" }));
        fireEvent.click(screen.getByText("Log out"));
        await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Could not sign out. Try again."));
    });
    it("opens a suggested book from the search box", () => {
        found.list = [HAMLET];
        show();
        fireEvent.focus(screen.getByRole("combobox"));
        fireEvent.click(screen.getByRole("option", { name: "Hamlet" }));
        expect(screen.getByTestId("where").textContent).toBe("/book/65a1b2c3d4e5f60718293a01");
    });
});