// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { DemoTicket, GoogleButton, GuestLink, OrDivider } from "./AuthParts";

afterEach(cleanup);

describe("auth parts", () => {
    it("the demo ticket calls onClick and can be switched off", () => {
        const onClick = vi.fn();
        const { rerender } = render(<DemoTicket onClick={onClick} />);
        fireEvent.click(screen.getByRole("button", { name: /Try the demo account/ }));
        expect(onClick).toHaveBeenCalledTimes(1);
        rerender(<DemoTicket onClick={onClick} disabled />);
        expect(screen.getByRole("button", { name: /Try the demo account/ }).disabled).toBe(true);
    });

    it("the Google button calls onClick and can be switched off", () => {
        const onClick = vi.fn();
        const { rerender } = render(<GoogleButton onClick={onClick} />);
        fireEvent.click(screen.getByRole("button", { name: "Continue with Google" }));
        expect(onClick).toHaveBeenCalledTimes(1);
        rerender(<GoogleButton onClick={onClick} disabled />);
        expect(screen.getByRole("button", { name: "Continue with Google" }).disabled).toBe(true);
    });

    it("the guest link goes to the shop and says what guests can do", () => {
        render(
            <MemoryRouter>
                <GuestLink />
            </MemoryRouter>,
        );
        expect(screen.getByRole("link", { name: "Browse as guest" }).getAttribute("href")).toBe("/shop");
        expect(screen.getByText(/You need to log in to buy/)).toBeTruthy();
    });

    it("the or line says or", () => {
        render(<OrDivider />);
        expect(screen.getByText("or")).toBeTruthy();
    });
});