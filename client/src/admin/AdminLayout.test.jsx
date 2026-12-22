// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import AdminLayout from "./AdminLayout";

// The real auth store starts Firebase; the layout only needs to know who is logged in.
const auth = vi.hoisted(() => ({ user: { uid: "u1", email: "boss@example.com" } }));
vi.mock("@/store/authStore", () => ({ useAuthStore: (select) => select(auth) }));

afterEach(cleanup);

const show = (url = "/admin") =>
    render(
        <MemoryRouter initialEntries={[url]}>
            <Routes>
                <Route path="/admin" element={<AdminLayout />}>
                    <Route index element={<p>overview page</p>} />
                    <Route path="books" element={<p>books page</p>} />
                </Route>
            </Routes>
        </MemoryRouter>,
    );

describe("AdminLayout", () => {
    it("starts with a skip link that leads to the main area", () => {
        show();
        expect(screen.getByRole("link", { name: "Skip to content" }).getAttribute("href")).toBe("#main");
        expect(screen.getByRole("main").id).toBe("main");
    });

    it("shows the page inside the main area", () => {
        show();
        expect(within(screen.getByRole("main")).getByText("overview page")).toBeTruthy();
    });

    it("has the header: a logo link to the admin home, who is logged in, and a way back to the shop", () => {
        show();
        const header = screen.getByRole("banner");
        expect(within(header).getByRole("link", { name: "Pagewise admin" }).getAttribute("href")).toBe("/admin");
        expect(within(header).getByText("boss@example.com")).toBeTruthy();
        expect(within(header).getByRole("link", { name: /The shop/ }).getAttribute("href")).toBe("/shop");
        expect(within(header).getByRole("button", { name: "Dark theme" })).toBeTruthy();
    });

    it("has a sidebar of sections", () => {
        show();
        const nav = screen.getByRole("navigation", { name: "Admin" });
        expect(within(nav).getAllByRole("link").map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
            ["Overview", "/admin"],
            ["Books", "/admin/books"],
            ["Orders", "/admin/orders"],
        ]);
    });

    it("marks the section you are in, and only that one", () => {
        show("/admin/books");
        const nav = screen.getByRole("navigation", { name: "Admin" });
        expect(within(nav).getByRole("link", { name: "Books" }).getAttribute("aria-current")).toBe("page");
        // Overview is "/admin": it must not stay lit while you are in /admin/books
        expect(within(nav).getByRole("link", { name: "Overview" }).getAttribute("aria-current")).toBeNull();
        expect(screen.getByText("books page")).toBeTruthy();
    });

    it("marks Overview on the admin home", () => {
        show("/admin");
        expect(screen.getByRole("link", { name: "Overview" }).getAttribute("aria-current")).toBe("page");
    });
});