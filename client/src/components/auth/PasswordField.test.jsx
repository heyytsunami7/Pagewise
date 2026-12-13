// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import PasswordField from "./PasswordField";

afterEach(cleanup);

describe("PasswordField", () => {
    it("hides the password to begin with", () => {
        render(<PasswordField id="password" label="Password" />);
        expect(screen.getByLabelText("Password").type).toBe("password");
        const toggle = screen.getByRole("button", { name: "Show" });
        expect(toggle.getAttribute("aria-pressed")).toBe("false");
        expect(toggle.getAttribute("aria-controls")).toBe("password");
    });

    it("shows and hides it again with the button, keeping what was typed", () => {
        render(<PasswordField id="password" label="Password" />);
        const input = screen.getByLabelText("Password");
        fireEvent.change(input, { target: { value: "secret1" } });
        fireEvent.click(screen.getByRole("button", { name: "Show" }));
        expect(input.type).toBe("text");
        expect(input.value).toBe("secret1");
        expect(screen.getByRole("button", { name: "Hide" }).getAttribute("aria-pressed")).toBe("true");
        fireEvent.click(screen.getByRole("button", { name: "Hide" }));
        expect(input.type).toBe("password");
    });

    it("is not a submit button, so it never sends the form", () => {
        render(<PasswordField id="password" label="Password" />);
        expect(screen.getByRole("button", { name: "Show" }).getAttribute("type")).toBe("button");
    });

    it("shows its error like any other field", () => {
        render(<PasswordField id="password" label="Password" error="Enter your password" />);
        expect(screen.getByText("Enter your password")).toBeTruthy();
    });
});