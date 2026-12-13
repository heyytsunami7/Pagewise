// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import Signup from "./Signup";

const auth = vi.hoisted(() => ({ signup: vi.fn(), loginWithGoogle: vi.fn() }));
vi.mock("@/store/authStore", () => ({ useAuthStore: (select) => select(auth) }));
vi.mock("react-hot-toast", () => ({ default: { success: vi.fn(), error: vi.fn() } }));

function Where() {
    const { pathname } = useLocation();
    return <p data-testid="where">{pathname}</p>;
}

const show = (entry = "/sign-up") =>
    render(
        <MemoryRouter initialEntries={[entry]}>
            <Routes>
                <Route path="/sign-up" element={<Signup />} />
                <Route path="*" element={<Where />} />
            </Routes>
        </MemoryRouter>,
    );
const fill = (email, password) => {
    fireEvent.change(screen.getByLabelText("Email address"), { target: { value: email } });
    fireEvent.change(screen.getByLabelText(/^Password/), { target: { value: password } });
};
const submit = () => fireEvent.submit(screen.getByRole("button", { name: /Sign up/ }).closest("form"));

beforeEach(() => {
    auth.signup = vi.fn(() => Promise.resolve());
    auth.loginWithGoogle = vi.fn(() => Promise.resolve());
});
afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe("Signup", () => {
    it("is a blank borrower's card with email and password", () => {
        show();
        expect(screen.getByRole("heading", { level: 2, name: "Sign up" })).toBeTruthy();
        expect(screen.getByLabelText("Email address").type).toBe("email");
        expect(screen.getByLabelText(/^Password/).type).toBe("password");
        expect(document.title).toBe("Sign up | Pagewise");
    });

    it("makes the account, stamps the card, then goes home", async () => {
        const { container } = show();
        fill(" kim@example.com", "secret1");
        submit();
        expect(auth.signup).toHaveBeenCalledWith("kim@example.com", "secret1");
        await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Account created"));
        expect(container.querySelector(".card-stamp").textContent).toBe("Card issued");
        expect(container.querySelector(".card-stamp").className).toContain("card-stamp-on");
        expect(screen.getByRole("status").textContent).toBe("Account created for kim@example.com. Taking you back to the shop…");
        await waitFor(() => expect(screen.getByTestId("where").textContent).toBe("/"), { timeout: 3000 });
    });

    it("asks for a real email and a password of at least 6 characters, without calling the server", () => {
        show();
        fill("nope", "abc");
        submit();
        expect(screen.getByText("Enter a valid email")).toBeTruthy();
        expect(screen.getByText("Password must be at least 6 characters")).toBeTruthy();
        expect(auth.signup).not.toHaveBeenCalled();
    });

    it("tells the visitor when the email already has an account", async () => {
        auth.signup = vi.fn(() => Promise.reject(Object.assign(new Error("Firebase: Error"), { code: "auth/email-already-in-use" })));
        show();
        fill("kim@example.com", "secret1");
        submit();
        expect((await screen.findByRole("alert")).textContent).toContain("That email already has a card. Log in instead.");
        expect(screen.queryByTestId("where")).toBeNull();
    });

    it("shows other errors in their own words, with a fallback", async () => {
        auth.signup = vi.fn(() => Promise.reject(new Error("Network down")));
        show();
        fill("kim@example.com", "secret1");
        submit();
        expect((await screen.findByRole("alert")).textContent).toContain("Network down");
        cleanup();
        auth.signup = vi.fn(() => Promise.reject({}));
        show();
        fill("kim@example.com", "secret1");
        submit();
        expect((await screen.findByRole("alert")).textContent).toContain("We couldn't make your card. Try again.");
    });

    it("signs up with Google too", async () => {
        show();
        fireEvent.click(screen.getByRole("button", { name: "Continue with Google" }));
        await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Logged in"));
        expect(await screen.findByText(/Account created for Google/)).toBeTruthy();
    });

    it("links back to login and to browsing as a guest", () => {
        show();
        expect(screen.getByRole("link", { name: "Log in here" }).getAttribute("href")).toBe("/login");
        expect(screen.getByRole("link", { name: "Browse as guest" }).getAttribute("href")).toBe("/shop");
    });
});