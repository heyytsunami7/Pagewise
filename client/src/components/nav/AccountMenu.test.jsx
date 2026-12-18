// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AccountMenu from "./AccountMenu";

afterEach(cleanup);

const user = { uid: "u1", displayName: "Saksham Rana", email: "s@example.com" };
const show = (props) =>
    render(
        <MemoryRouter>
            <AccountMenu {...props} />
        </MemoryRouter>,
    );
const openMenu = () => fireEvent.click(screen.getByRole("button", { name: /^Account/ }));

describe("AccountMenu", () => {
    it("shows a Log in link when nobody is logged in", () => {
        show({ user: null });
        expect(screen.getByRole("link", { name: "Log in" }).getAttribute("href")).toBe("/login");
        expect(screen.queryByRole("button")).toBeNull();
    });

    it("shows the person's initial on a closed button", () => {
        show({ user });
        const button = screen.getByRole("button", { name: "Account: Saksham Rana" });
        expect(button.textContent).toBe("S");
        expect(button.getAttribute("aria-expanded")).toBe("false");
        expect(screen.queryByText("Log out")).toBeNull();
    });

    it("falls back to the email, then to a plain label, for the name", () => {
        show({ user: { uid: "u2", email: "kim@example.com" } });
        expect(screen.getByRole("button", { name: "Account: kim@example.com" }).textContent).toBe("k");
        cleanup();
        show({ user: { uid: "u3" } });
        expect(screen.getByRole("button", { name: "Account: Account" }).textContent).toBe("A");
    });

    it("opens a card with the name and Log out", () => {
        show({ user });
        openMenu();
        expect(screen.getByRole("button", { name: /^Account/ }).getAttribute("aria-expanded")).toBe("true");
        expect(screen.getByText("Log out")).toBeTruthy();
        expect(screen.queryByText("Dashboard")).toBeNull();
    });
    it("links to My orders for everyone who is logged in, and closes when it is used", () => {
        show({ user });
        openMenu();
        const link = screen.getByRole("link", { name: "My orders" });
        expect(link.getAttribute("href")).toBe("/orders");
        fireEvent.click(link);
        expect(screen.queryByText("Log out")).toBeNull();
    });
    it("shows Dashboard to admins only", () => {
        show({ user, isAdmin: true });
        openMenu();
        expect(screen.getByRole("link", { name: "Dashboard" }).getAttribute("href")).toBe("/admin");
    });

    it("logs out and closes the card", () => {
        const onLogout = vi.fn();
        show({ user, onLogout });
        openMenu();
        fireEvent.click(screen.getByText("Log out"));
        expect(onLogout).toHaveBeenCalledTimes(1);
        expect(screen.queryByText("Log out")).toBeNull();
    });

    it("closes on Escape and gives the focus back to the button", () => {
        show({ user });
        openMenu();
        fireEvent.keyDown(document, { key: "Escape" });
        expect(screen.queryByText("Log out")).toBeNull();
        expect(document.activeElement).toBe(screen.getByRole("button", { name: /^Account/ }));
    });

    it("closes when you click outside, but not when you click inside", () => {
        show({ user });
        openMenu();
        fireEvent.pointerDown(screen.getByText("Saksham Rana"));
        expect(screen.getByText("Log out")).toBeTruthy();
        fireEvent.pointerDown(document.body);
        expect(screen.queryByText("Log out")).toBeNull();
    });
});