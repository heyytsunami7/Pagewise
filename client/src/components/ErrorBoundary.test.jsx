// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import ErrorBoundary from "./ErrorBoundary";

function Crash() {
    throw new Error("boom");
}

beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => { }); // React logs every caught crash
});
afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
});

describe("ErrorBoundary", () => {
    it("shows what is inside it when nothing goes wrong", () => {
        render(
            <ErrorBoundary>
                <p>all fine</p>
            </ErrorBoundary>,
        );
        expect(screen.getByText("all fine")).toBeTruthy();
        expect(screen.queryByRole("alert")).toBeNull();
    });

    it("replaces a crash with an error notice, and logs it", () => {
        render(
            <ErrorBoundary>
                <Crash />
            </ErrorBoundary>,
        );
        expect(screen.getByRole("alert").textContent).toContain("The page crashed");
        expect(console.error).toHaveBeenCalledWith(expect.objectContaining({ message: "boom" }), expect.any(String));
    });

    it("reloads the page when the visitor tries again", () => {
        const reload = vi.fn();
        vi.stubGlobal("location", { ...window.location, reload });
        render(
            <ErrorBoundary>
                <Crash />
            </ErrorBoundary>,
        );
        fireEvent.click(screen.getByRole("button", { name: "Try again" }));
        expect(reload).toHaveBeenCalled();
        vi.unstubAllGlobals();
    });
});