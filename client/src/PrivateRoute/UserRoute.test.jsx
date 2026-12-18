// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import UserRoute from "./UserRoute";

// The real auth store starts Firebase; the guard only reads these two things from it.
const auth = vi.hoisted(() => ({ state: {} }));
vi.mock("@/store/authStore", () => ({ useAuthStore: (select) => select(auth.state) }));

afterEach(cleanup);

function LoginPage() {
    const { state } = useLocation();
    return <p>login page, came from {state?.from?.pathname}</p>;
}

const show = (state) => {
    auth.state = state;
    return render(
        <MemoryRouter initialEntries={["/checkout"]}>
            <Routes>
                <Route
                    path="/checkout"
                    element={
                        <UserRoute>
                            <p>checkout page</p>
                        </UserRoute>
                    }
                />
                <Route path="/login" element={<LoginPage />} />
            </Routes>
        </MemoryRouter>,
    );
};

describe("UserRoute", () => {
    it("shows the page to anyone who is logged in", () => {
        show({ user: { uid: "u1" }, loading: false });
        expect(screen.getByText("checkout page")).toBeTruthy();
    });

    it("waits while the login is still being checked, without redirecting", () => {
        show({ user: null, loading: true });
        expect(screen.queryByText("checkout page")).toBeNull();
        expect(screen.queryByText(/login page/)).toBeNull();
        expect(screen.getByRole("status")).toBeTruthy();
    });

    it("sends a visitor who is not logged in to the login page, remembering where they were going", () => {
        show({ user: null, loading: false });
        expect(screen.getByText("login page, came from /checkout")).toBeTruthy();
        expect(screen.queryByText("checkout page")).toBeNull();
    });
});