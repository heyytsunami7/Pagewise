// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Home from "./Home";

vi.mock("@/hooks/useFetch", () => ({ useFetch: () => ({ data: null, error: null, loading: true }) }));

afterEach(cleanup);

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
});