// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, act } from "@testing-library/react";
import ThemeToggle from "./ThemeToggle";
import { useThemeStore } from "@/store/themeStore";

afterEach(() => {
    cleanup();
    localStorage.clear();
    act(() => {
        document.documentElement.dataset.theme = "light";
        useThemeStore.setState({ theme: "light" });
    });
});

describe("ThemeToggle", () => {
    it("starts unpressed in light mode, with a moon", () => {
        const { container } = render(<ThemeToggle />);
        expect(screen.getByRole("button", { name: "Dark theme" }).getAttribute("aria-pressed")).toBe("false");
        expect(container.querySelector("circle")).toBeNull();
    });

    it("switches the page to dark, remembers it, and shows a sun", () => {
        const { container } = render(<ThemeToggle />);
        fireEvent.click(screen.getByRole("button", { name: "Dark theme" }));
        expect(document.documentElement.dataset.theme).toBe("dark");
        expect(localStorage.getItem("theme")).toBe("dark");
        expect(screen.getByRole("button", { name: "Dark theme" }).getAttribute("aria-pressed")).toBe("true");
        expect(container.querySelector("circle")).not.toBeNull();
    });

    it("switches back to light on a second click", () => {
        render(<ThemeToggle />);
        const button = screen.getByRole("button", { name: "Dark theme" });
        fireEvent.click(button);
        fireEvent.click(button);
        expect(document.documentElement.dataset.theme).toBe("light");
        expect(button.getAttribute("aria-pressed")).toBe("false");
    });
});