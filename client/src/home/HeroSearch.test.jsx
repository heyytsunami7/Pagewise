// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import HeroSearch from "./HeroSearch";

// jsdom has no IntersectionObserver; this one records that the bar is being watched.
const watched = [];
class FakeObserver {
    observe(element) {
        watched.push(element);
    }
    disconnect() { }
}

afterEach(() => {
    cleanup();
    watched.length = 0;
    vi.unstubAllGlobals();
});

const type = (text) => fireEvent.change(screen.getByRole("searchbox"), { target: { value: text } });

describe("HeroSearch", () => {
    it("is a labelled search form with a Search button", () => {
        render(<HeroSearch />);
        expect(screen.getByRole("search")).toBeTruthy();
        expect(screen.getByRole("searchbox", { name: "Search a title, author or mood" })).toBeTruthy();
        expect(screen.getByRole("button", { name: "Search" })).toBeTruthy();
    });

    it("sends the trimmed text on submit, and an empty string for a blank box", () => {
        const onSearch = vi.fn();
        render(<HeroSearch onSearch={onSearch} />);
        type("  cosy mystery ");
        fireEvent.submit(screen.getByRole("search"));
        type("   ");
        fireEvent.submit(screen.getByRole("search"));
        expect(onSearch.mock.calls).toEqual([["cosy mystery"], [""]]);
    });

    it("does not search while typing", () => {
        const onSearch = vi.fn();
        render(<HeroSearch onSearch={onSearch} />);
        type("hobbit");
        expect(onSearch).not.toHaveBeenCalled();
    });

    it("lets the navbar know when it is on screen, so the navbar can hide its own search", () => {
        vi.stubGlobal("IntersectionObserver", FakeObserver);
        render(<HeroSearch />);
        expect(watched).toEqual([screen.getByRole("search")]);
    });

    it("does not crash without onSearch", () => {
        render(<HeroSearch />);
        fireEvent.submit(screen.getByRole("search"));
    });
});