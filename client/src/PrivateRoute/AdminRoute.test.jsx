// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import AdminRoute from "./AdminRoute";

// The real auth store starts Firebase; the guard only reads these three things from it.
const auth = vi.hoisted(() => ({ state: {} }));
vi.mock("../store/authStore", () => ({ useAuthStore: (select) => select(auth.state) }));

afterEach(cleanup);

function LoginPage() {
    const { state } = useLocation();
    return <p>login page, came from {state?.from?.pathname}</p>;
}

const show = (state) => {
    auth.state = state;
    return render(
        <MemoryRouter initialEntries={["/admin/books"]}>
            <Routes>
                <Route
                    path="/admin/books"
                    element={
                        <AdminRoute>
                            <p>secret admin page</p>
                        </AdminRoute>
                    }
                />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/" element={<p>home page</p>} />
            </Routes>
        </MemoryRouter>,
    );
};

describe("AdminRoute", () => {
    it("shows the page to a logged-in admin", () => {
        show({ user: { uid: "u1" }, isAdmin: true, loading: false });
        expect(screen.getByText("secret admin page")).toBeTruthy();
    });

    it("waits while the login is still being checked, without redirecting", () => {
        show({ user: null, isAdmin: false, loading: true });
        expect(screen.queryByText("secret admin page")).toBeNull();
        expect(screen.queryByText(/login page/)).toBeNull();
        expect(screen.queryByText("home page")).toBeNull();
    });

    it("sends a visitor who is not logged in to the login page, remembering where they were going", () => {
        show({ user: null, isAdmin: false, loading: false });
        expect(screen.getByText("login page, came from /admin/books")).toBeTruthy();
        expect(screen.queryByText("secret admin page")).toBeNull();
    });

    it("sends a logged-in visitor who is not an admin to the home page", () => {
        show({ user: { uid: "u2" }, isAdmin: false, loading: false });
        expect(screen.getByText("home page")).toBeTruthy();
        expect(screen.queryByText("secret admin page")).toBeNull();
    });
});