// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Home from "./Home";

const fetched = vi.hoisted(() => ({ paths: [] }));
vi.mock("@/hooks/useFetch", () => ({
    useFetch: (path) => {
        fetched.paths.push(path);
        return { data: path === "/stats" ? { books: 250, categories: 10, freeToRead: 38 } : null, error: null, loading: false };
    },
}));

afterEach(() => {
    cleanup();
    fetched.paths = [];
});

describe("Home", () => {
    it("starts with the hero and sets the plain site title", () => {
        render(
            <MemoryRouter>
                <Home />
            </MemoryRouter>,
        );
        expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("What will you read next?");
        expect(document.title).toBe("Pagewise");
    });

    it("asks for the shop's numbers once and shares them with the hero and the trust strip", () => {
        render(
            <MemoryRouter>
                <Home />
            </MemoryRouter>,
        );
        expect(fetched.paths.filter((path) => path === "/stats")).toHaveLength(1);
        expect(screen.getByText(/250 books on the shelf/)).toBeTruthy();
        expect(screen.getByText("38 books you can read online")).toBeTruthy();
    });
});