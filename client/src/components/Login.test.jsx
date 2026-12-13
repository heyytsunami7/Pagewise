// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import Login from "./Login";

// The real auth store starts Firebase; the page only needs these two actions.
const auth = vi.hoisted(() => ({ login: vi.fn(), loginWithGoogle: vi.fn() }));
vi.mock("@/store/authStore", () => ({ useAuthStore: (select) => select(auth) }));
vi.mock("react-hot-toast", () => ({ default: { success: vi.fn(), error: vi.fn() } }));

function Where() {
    const { pathname } = useLocation();
    return <p data-testid="where">{pathname}</p>;
}

const show = (entry = "/login") =>
    render(
        <MemoryRouter initialEntries={[entry]}>
            <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="*" element={<Where />} />
            </Routes>
        </MemoryRouter>,
    );
const fill = (email, password) => {
    fireEvent.change(screen.getByLabelText("Email address"), { target: { value: email } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
};
const submit = () => fireEvent.submit(screen.getByRole("button", { name: /Log in/ }).closest("form"));

beforeEach(() => {
    auth.login = vi.fn(() => Promise.resolve());
    auth.loginWithGoogle = vi.fn(() => Promise.resolve());
});
afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    vi.unstubAllEnvs();
});

describe("Login", () => {
    it("is the borrower's card with a labelled email and password", () => {
        show();
        expect(screen.getByRole("heading", { level: 2, name: "Log in" })).toBeTruthy();
        expect(screen.getByLabelText("Email address").type).toBe("email");
        expect(screen.getByLabelText("Password").type).toBe("password");
        expect(document.title).toBe("Log in | Pagewise");
    });

    it("logs in with the trimmed email, stamps the card, then goes home", async () => {
        const { container } = show();
        fill("  kim@example.com ", "secret1");
        submit();
        expect(auth.login).toHaveBeenCalledWith("kim@example.com", "secret1");
        expect(toast.success).not.toHaveBeenCalled(); // not until the server has said yes
        await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Logged in"));
        expect(container.querySelector(".card-stamp").className).toContain("card-stamp-on");
        expect(screen.getByRole("status").textContent).toBe("Logged in as kim@example.com. Taking you back to the shop…");
        expect(screen.getByRole("button", { name: "Stamped ✓" })).toBeTruthy();
        // the stamp lands first, then the page changes
        expect(screen.queryByTestId("where")).toBeNull();
        await waitFor(() => expect(screen.getByTestId("where").textContent).toBe("/"), { timeout: 3000 });
    });

    it("has a Show button on the password line", () => {
        show();
        fireEvent.click(screen.getByRole("button", { name: "Show" }));
        expect(screen.getByLabelText("Password").type).toBe("text");
    });

    it("does not stamp the card for a wrong password, and lets the visitor try again", async () => {
        auth.login = vi.fn(() => Promise.reject(new Error("nope")));
        const { container } = show();
        fill("kim@example.com", "wrong-pass");
        submit();
        await screen.findByRole("alert");
        expect(container.querySelector(".card-stamp").className).not.toContain("card-stamp-on");
        expect(screen.getByRole("button", { name: /Log in/ }).getAttribute("aria-busy")).toBe("false");
    });

    it("goes back to the page the visitor came from", async () => {
        render(
            <MemoryRouter initialEntries={[{ pathname: "/login", state: { from: { pathname: "/shop" } } }]}>
                <Routes>
                    <Route path="/login" element={<Login />} />
                    <Route path="*" element={<Where />} />
                </Routes>
            </MemoryRouter>,
        );
        fill("kim@example.com", "secret1");
        submit();
        await waitFor(() => expect(screen.getByTestId("where").textContent).toBe("/shop"), { timeout: 3000 });
    });

    it("explains empty or wrong fields next to them, and does not call the server", () => {
        show();
        fill("not-an-email", "");
        submit();
        expect(screen.getByText("Enter a valid email")).toBeTruthy();
        expect(screen.getByText("Enter your password")).toBeTruthy();
        expect(screen.getByLabelText("Email address").getAttribute("aria-invalid")).toBe("true");
        expect(screen.getByLabelText("Email address").getAttribute("aria-describedby")).toBe("email-error");
        expect(document.activeElement).toBe(screen.getByLabelText("Email address"));
        expect(auth.login).not.toHaveBeenCalled();
    });

    it("shows a stamped notice and stays put when the details are wrong", async () => {
        auth.login = vi.fn(() => Promise.reject(new Error("auth/invalid-credential")));
        show();
        fill("kim@example.com", "wrong-pass");
        submit();
        const alert = await screen.findByRole("alert");
        expect(alert.textContent).toContain("Not stamped");
        expect(alert.textContent).toContain("That email and password don't match. Try again.");
        expect(screen.queryByTestId("where")).toBeNull();
    });

    it("clears the notice when the visitor starts typing again", async () => {
        auth.login = vi.fn(() => Promise.reject(new Error("nope")));
        show();
        fill("kim@example.com", "wrong-pass");
        submit();
        await screen.findByRole("alert");
        fireEvent.change(screen.getByLabelText("Password"), { target: { value: "wrong-pass2" } });
        expect(screen.queryByRole("alert")).toBeNull();
    });

    it("logs in with Google, and shows Google's message if it fails", async () => {
        show();
        fireEvent.click(screen.getByRole("button", { name: "Continue with Google" }));
        await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Logged in"));
        expect(await screen.findByText(/Logged in as Google/)).toBeTruthy();
        cleanup();
        auth.loginWithGoogle = vi.fn(() => Promise.reject(new Error("Popup closed by user")));
        show();
        fireEvent.click(screen.getByRole("button", { name: "Continue with Google" }));
        expect((await screen.findByRole("alert")).textContent).toContain("Popup closed by user");
    });

    it("links to sign up and to browsing as a guest", () => {
        show();
        expect(screen.getByRole("link", { name: "sign up here" }).getAttribute("href")).toBe("/sign-up");
        expect(screen.getByRole("link", { name: "Browse as guest" }).getAttribute("href")).toBe("/shop");
    });

    it("offers the demo ticket only when a demo account is set up", async () => {
        show();
        expect(screen.queryByRole("button", { name: /Try the demo account/ })).toBeNull();
        cleanup();
        vi.stubEnv("VITE_DEMO_EMAIL", "demo@example.com");
        vi.stubEnv("VITE_DEMO_PASSWORD", "demo-pass");
        vi.resetModules();
        const { default: LoginWithDemo } = await import("./Login");
        render(
            <MemoryRouter initialEntries={["/login"]}>
                <Routes>
                    <Route path="/login" element={<LoginWithDemo />} />
                    <Route path="*" element={<Where />} />
                </Routes>
            </MemoryRouter>,
        );
        fireEvent.click(screen.getByRole("button", { name: /Try the demo account/ }));
        await waitFor(() => expect(auth.login).toHaveBeenCalledWith("demo@example.com", "demo-pass"));
    });
});