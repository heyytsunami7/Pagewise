// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import AuthField from "./AuthField";

afterEach(cleanup);

describe("AuthField", () => {
    it("joins the label to the input", () => {
        render(<AuthField id="email" name="email" label="Email address" type="email" />);
        const input = screen.getByLabelText("Email address");
        expect(input.id).toBe("email");
        expect(input.getAttribute("name")).toBe("email");
        expect(input.getAttribute("aria-invalid")).toBe("false");
        expect(input.getAttribute("aria-describedby")).toBeNull();
    });

    it("shows an error, marks the input invalid and points to the message", () => {
        render(<AuthField id="email" label="Email address" error="Enter a valid email" />);
        const input = screen.getByLabelText("Email address");
        expect(input.getAttribute("aria-invalid")).toBe("true");
        expect(input.getAttribute("aria-describedby")).toBe("email-error");
        expect(screen.getByText("Enter a valid email").id).toBe("email-error");
    });

    it("shows no message when there is no error", () => {
        const { container } = render(<AuthField id="email" label="Email address" />);
        expect(container.querySelector("p")).toBeNull();
    });

    it("puts an action (like Show) beside the input and leaves room for it", () => {
        render(<AuthField id="password" label="Password" type="password" action={<button type="button">Show</button>} />);
        expect(screen.getByRole("button", { name: "Show" })).toBeTruthy();
        expect(screen.getByLabelText("Password").className).toContain("pr-16");
    });

    it("passes the ref and other input props through", () => {
        const ref = { current: null };
        render(<AuthField ref={ref} id="email" label="Email address" placeholder="you@example.com" autoComplete="email" />);
        expect(ref.current).toBe(screen.getByLabelText("Email address"));
        expect(ref.current.getAttribute("placeholder")).toBe("you@example.com");
        expect(ref.current.getAttribute("autocomplete")).toBe("email");
    });
});