// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AdminHome from "./AdminHome";

const auth = vi.hoisted(() => ({ user: null }));
vi.mock("@/store/authStore", () => ({ useAuthStore: (select) => select(auth) }));

afterEach(cleanup);

const show = (user) => {
    auth.user = user;
    return render(
        <MemoryRouter>
            <AdminHome />
        </MemoryRouter>,
    );
};

describe("AdminHome", () => {
    it("welcomes the admin by name, or by email when there is no name", () => {
        show({ displayName: "Saksham", email: "boss@example.com" });
        expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Welcome, Saksham");
        cleanup();
        show({ email: "boss@example.com" });
        expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Welcome, boss@example.com");
    });

    it("links to the books and orders sections", () => {
        show({ email: "boss@example.com" });
        expect(screen.getByRole("link", { name: /Books/ }).getAttribute("href")).toBe("/admin/books");
        expect(screen.getByRole("link", { name: /Orders/ }).getAttribute("href")).toBe("/admin/orders");
    });

    it("sets the tab title", () => {
        show({ email: "boss@example.com" });
        expect(document.title).toBe("Admin | Pagewise");
    });
});