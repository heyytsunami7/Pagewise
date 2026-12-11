// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import NavSearch from "./NavSearch";

afterEach(cleanup);

const type = (text) => fireEvent.change(screen.getByRole("searchbox"), { target: { value: text } });

describe("NavSearch", () => {
    it("is a search form with a labelled box and button", () => {
        render(<NavSearch />);
        expect(screen.getByRole("search")).toBeTruthy();
        expect(screen.getByRole("searchbox", { name: "Search books or authors" })).toBeTruthy();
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
        expect(screen.getByRole("searchbox").value).toBe("tolkien");
    });

    it("does not crash when no onSearch is given", () => {
        render(<NavSearch />);
        fireEvent.submit(screen.getByRole("search"));
    });
});