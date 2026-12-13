// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import PopularChips from "./PopularChips";

afterEach(cleanup);

function Where() {
    const { pathname, search } = useLocation();
    return <p data-testid="where">{pathname + search}</p>;
}

const CATEGORIES = [
    { category: "Fiction", count: 40 },
    { category: "Mystery", count: 31 },
    { category: "Fantasy", count: 25 },
    { category: "Horror", count: 0 },
    { category: "History", count: 22 },
    { category: "Humor", count: 18 },
    { category: "Business", count: 9 },
    { category: "Biography", count: 14 },
];

const show = (categories) =>
    render(
        <MemoryRouter>
            <Routes>
                <Route path="/" element={<PopularChips categories={categories} />} />
                <Route path="*" element={<Where />} />
            </Routes>
        </MemoryRouter>,
    );

describe("PopularChips", () => {
    it("shows the five biggest categories, biggest first", () => {
        show(CATEGORIES);
        const group = screen.getByRole("group", { name: "Popular categories" });
        expect(within(group).getAllByRole("button").map((b) => b.textContent)).toEqual(["Fiction", "Mystery", "Fantasy", "History", "Humor"]);
        expect(screen.getByText("Popular:")).toBeTruthy();
    });

    it("never shows a category with no books", () => {
        show([{ category: "Horror", count: 0 }, { category: "Fiction", count: 3 }]);
        expect(screen.queryByRole("button", { name: "Horror" })).toBeNull();
        expect(screen.getByRole("button", { name: "Fiction" })).toBeTruthy();
    });

    it("does not change the list it was given", () => {
        const given = [...CATEGORIES];
        show(given);
        expect(given).toEqual(CATEGORIES);
    });

    it("opens the shop on the chosen category", () => {
        show(CATEGORIES);
        fireEvent.click(screen.getByRole("button", { name: "Mystery" }));
        expect(screen.getByTestId("where").textContent).toBe("/shop?category=Mystery");
    });

    it("shows nothing before the categories arrive, or when none have books", () => {
        expect(show(undefined).container.firstChild).toBeNull();
        cleanup();
        expect(show([]).container.firstChild).toBeNull();
        cleanup();
        expect(show([{ category: "Fiction", count: 0 }]).container.firstChild).toBeNull();
    });
});