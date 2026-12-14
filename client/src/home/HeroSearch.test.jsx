// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import HeroSearch from "./HeroSearch";

// what the search box suggests; the tests decide
const found = vi.hoisted(() => ({ list: [] }));
vi.mock("@/hooks/useSuggestions", () => ({ useSuggestions: () => found.list }));
const HAMLET = { _id: "65a1b2c3d4e5f60718293a01", title: "Hamlet" };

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
    found.list = [];
    watched.length = 0;
    vi.unstubAllGlobals();
});

const type = (text) => fireEvent.change(screen.getByRole("combobox"), { target: { value: text } });

describe("HeroSearch", () => {
    it("is a labelled search form with a Search button", () => {
        render(<HeroSearch />);
        expect(screen.getByRole("search")).toBeTruthy();
        expect(screen.getByRole("combobox", { name: "Search a title, author or mood" })).toBeTruthy();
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

    it("offers matching titles and tells onPick which book was chosen", () => {
        found.list = [HAMLET];
        const onPick = vi.fn();
        render(<HeroSearch onPick={onPick} />);
        fireEvent.focus(screen.getByRole("combobox"));
        fireEvent.click(screen.getByRole("option", { name: "Hamlet" }));
        expect(onPick).toHaveBeenCalledWith(HAMLET);
    });
});