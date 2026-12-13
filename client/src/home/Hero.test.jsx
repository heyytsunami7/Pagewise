// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import Hero from "./Hero";

const fetched = vi.hoisted(() => ({ calls: [], stats: null, categories: null }));
// stats and categories come from the test; the fan's books stay empty here (HeroFan has its own tests)
vi.mock("@/hooks/useFetch", () => ({
    useFetch: (path, query) => {
        fetched.calls.push({ path, query });
        const data = { "/stats": fetched.stats, "/categories": fetched.categories }[path] ?? null;
        return { data, error: null, loading: !data };
    },
}));

function Where() {
    const { pathname, search } = useLocation();
    return <p data-testid="where">{pathname + search}</p>;
}

const show = () =>
    render(
        <MemoryRouter>
            <Routes>
                <Route path="/" element={<Hero />} />
                <Route path="*" element={<Where />} />
            </Routes>
        </MemoryRouter>,
    );

afterEach(() => {
    cleanup();
    fetched.calls = [];
    fetched.stats = null;
    fetched.categories = null;
});

describe("Hero", () => {
    it("asks the welcome question and has a search", () => {
        show();
        expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("What will you read next?");
        expect(screen.getByRole("search")).toBeTruthy();
        expect(screen.getByText("Prologue")).toBeTruthy();
    });

    it("puts the shop's real book count in the kicker", () => {
        fetched.stats = { books: 250, categories: 10, freeToRead: 38 };
        show();
        expect(fetched.calls.map((call) => call.path)).toContain("/stats");
        expect(screen.getByText(/Independent bookshop/).textContent).toBe("Independent bookshop · 250 books on the shelf");
    });

    it("keeps the kicker short while the numbers load, and never invents any", () => {
        show();
        expect(screen.getByText(/Independent bookshop/).textContent).toBe("Independent bookshop");
    });

    it("shows the biggest categories as chips, and opens the shop on one", () => {
        fetched.categories = { categories: [{ category: "Fiction", count: 40 }, { category: "Mystery", count: 31 }] };
        show();
        fireEvent.click(screen.getByRole("button", { name: "Mystery" }));
        expect(screen.getByTestId("where").textContent).toBe("/shop?category=Mystery");
    });

    it("takes the search to the shop", () => {
        show();
        fireEvent.change(screen.getByRole("searchbox"), { target: { value: "cosy mystery" } });
        fireEvent.submit(screen.getByRole("search"));
        expect(screen.getByTestId("where").textContent).toBe("/shop?q=cosy%20mystery");
    });

    it("takes an empty search to the plain shop", () => {
        show();
        fireEvent.submit(screen.getByRole("search"));
        expect(screen.getByTestId("where").textContent).toBe("/shop");
    });
});