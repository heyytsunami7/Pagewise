// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import NavSearch from "./NavSearch";

// what the search box suggests; the tests decide
const found = vi.hoisted(() => ({ list: [] }));
vi.mock("@/hooks/useSuggestions", () => ({ useSuggestions: () => found.list }));
const HAMLET = { _id: "65a1b2c3d4e5f60718293a01", title: "Hamlet" };

afterEach(() => {
    cleanup();
    found.list = [];
});

const type = (text) => fireEvent.change(screen.getByRole("combobox"), { target: { value: text } });

describe("NavSearch", () => {
    it("is a search form with a labelled box and button", () => {
        render(<NavSearch />);
        expect(screen.getByRole("search")).toBeTruthy();
        expect(screen.getByRole("combobox", { name: "Search books or authors" })).toBeTruthy();
        expect(screen.getByRole("button", { name: "Search" })).toBeTruthy();
    });

    it("calls onSearch with the typed text when the form is submitted", () => {
        const onSearch = vi.fn();
        render(<NavSearch onSearch={onSearch} />);
        type("dracula");
        fireEvent.submit(screen.getByRole("search"));
        expect(onSearch).toHaveBeenCalledWith("dracula");
    });

    it("trims the text, and sends an empty string for a blank box", () => {
        const onSearch = vi.fn();
        render(<NavSearch onSearch={onSearch} />);
        type("  jane austen  ");
        fireEvent.submit(screen.getByRole("search"));
        type("   ");
        fireEvent.submit(screen.getByRole("search"));
        expect(onSearch.mock.calls).toEqual([["jane austen"], [""]]);
    });

    it("does not search while typing, only on submit", () => {
        const onSearch = vi.fn();
        render(<NavSearch onSearch={onSearch} />);
        type("hobbit");
        expect(onSearch).not.toHaveBeenCalled();
    });

    it("starts with defaultValue in the box", () => {
        render(<NavSearch defaultValue="tolkien" />);
        expect(screen.getByRole("combobox").value).toBe("tolkien");
    });

    it("does not crash when no onSearch is given", () => {
        render(<NavSearch />);
        fireEvent.submit(screen.getByRole("search"));
    });

    it("offers matching titles and tells onPick which book was chosen", () => {
        found.list = [HAMLET];
        const onPick = vi.fn();
        render(<NavSearch onPick={onPick} />);
        fireEvent.focus(screen.getByRole("combobox"));
        fireEvent.click(screen.getByRole("option", { name: "Hamlet" }));
        expect(onPick).toHaveBeenCalledWith(HAMLET);
    });
});