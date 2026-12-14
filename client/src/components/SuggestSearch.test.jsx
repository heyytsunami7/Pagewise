// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, act } from "@testing-library/react";
import { useState } from "react";
import SuggestSearch from "./SuggestSearch";

const found = vi.hoisted(() => ({ list: [] }));
vi.mock("@/hooks/useSuggestions", () => ({ useSuggestions: () => found.list }));

const ITEMS = [
    { _id: "a1", title: "Hamlet" },
    { _id: "a2", title: "Hamnet" },
    { _id: "a3", title: "Hampstead Mysteries" },
];

function Box({ onSearch, onPick }) {
    const [value, setValue] = useState("ham");
    return (
        <SuggestSearch value={value} onChange={setValue} onSearch={onSearch} onPick={onPick} label="Search books" placeholder="Search" leading={<i data-testid="lead" />}>
            <button type="submit">Go</button>
        </SuggestSearch>
    );
}

beforeEach(() => {
    found.list = ITEMS;
});
afterEach(cleanup);

const setup = () => {
    const onSearch = vi.fn();
    const onPick = vi.fn();
    render(<Box onSearch={onSearch} onPick={onPick} />);
    const input = screen.getByRole("combobox", { name: "Search books" });
    fireEvent.focus(input);
    return { input, onSearch, onPick };
};
const options = () => screen.queryAllByRole("option");
const key = (input, name) => fireEvent.keyDown(input, { key: name });

describe("SuggestSearch", () => {
    it("is a search form around a combobox, with the leading part and the button in place", () => {
        const { input } = setup();
        expect(screen.getByRole("search")).toBeTruthy();
        expect(input.getAttribute("aria-autocomplete")).toBe("list");
        expect(input.getAttribute("autocomplete")).toBe("off");
        expect(screen.getByTestId("lead")).toBeTruthy();
        expect(screen.getByRole("button", { name: "Go" })).toBeTruthy();
    });

    it("shows the titles in a list when the box has the focus, and says how many", () => {
        const { input } = setup();
        expect(options().map((option) => option.textContent)).toEqual(["Hamlet", "Hamnet", "Hampstead Mysteries"]);
        expect(input.getAttribute("aria-expanded")).toBe("true");
        expect(input.getAttribute("aria-controls")).toBe(screen.getByRole("listbox").id);
        expect(screen.getByRole("status").textContent).toBe("3 suggestions");
    });

    it("shows no list, and no aria-controls, when there is nothing to suggest or the box has no focus", () => {
        found.list = [];
        const { input } = setup();
        expect(screen.queryByRole("listbox")).toBeNull();
        expect(input.getAttribute("aria-expanded")).toBe("false");
        expect(input.getAttribute("aria-controls")).toBeNull();
        cleanup();
        found.list = ITEMS;
        render(<Box />);
        expect(screen.queryByRole("listbox")).toBeNull(); // never focused
    });

    it("moves through the titles with Down and Up, wrapping round, and tells the screen reader which one", () => {
        const { input } = setup();
        key(input, "ArrowDown");
        expect(options()[0].getAttribute("aria-selected")).toBe("true");
        expect(input.getAttribute("aria-activedescendant")).toBe(options()[0].id);
        key(input, "ArrowDown");
        key(input, "ArrowDown");
        key(input, "ArrowDown");
        expect(options()[0].getAttribute("aria-selected")).toBe("true"); // wrapped
        key(input, "ArrowUp");
        expect(options()[2].getAttribute("aria-selected")).toBe("true");
    });

    it("starts from the last title when Up is the first key", () => {
        const { input } = setup();
        key(input, "ArrowUp");
        expect(options()[2].getAttribute("aria-selected")).toBe("true");
    });

    it("opens the highlighted book on Enter, instead of searching", () => {
        const { input, onSearch, onPick } = setup();
        key(input, "ArrowDown");
        key(input, "ArrowDown");
        key(input, "Enter");
        expect(onPick).toHaveBeenCalledWith(ITEMS[1]);
        expect(onSearch).not.toHaveBeenCalled();
        expect(screen.queryByRole("listbox")).toBeNull();
    });

    it("searches on submit when no title is highlighted, with the text trimmed", () => {
        const { onSearch, onPick } = setup();
        fireEvent.submit(screen.getByRole("search"));
        expect(onSearch).toHaveBeenCalledWith("ham");
        expect(onPick).not.toHaveBeenCalled();
        expect(screen.queryByRole("listbox")).toBeNull();
    });

    it("closes on Escape, and opens again on the next keystroke", () => {
        const { input } = setup();
        const notCancelled = fireEvent.keyDown(input, { key: "Escape" });
        expect(notCancelled).toBe(false); // the box does not clear itself
        expect(screen.queryByRole("listbox")).toBeNull();
        fireEvent.change(input, { target: { value: "hamn" } });
        expect(screen.getByRole("listbox")).toBeTruthy();
    });

    it("opens the list again with Down after Escape", () => {
        const { input } = setup();
        key(input, "Escape");
        key(input, "ArrowDown");
        expect(screen.getByRole("listbox")).toBeTruthy();
    });

    it("opens a book when its title is clicked, without taking the focus off the box", () => {
        const { onPick } = setup();
        const notCancelled = fireEvent.mouseDown(options()[2]);
        expect(notCancelled).toBe(false); // the mouse-down is stopped from blurring the input
        fireEvent.click(options()[2]);
        expect(onPick).toHaveBeenCalledWith(ITEMS[2]);
    });

    it("highlights the title under the mouse", () => {
        setup();
        fireEvent.mouseEnter(options()[1]);
        expect(options()[1].getAttribute("aria-selected")).toBe("true");
    });

    it("closes when the box loses the focus", () => {
        const { input } = setup();
        fireEvent.blur(input);
        expect(screen.queryByRole("listbox")).toBeNull();
    });

    it("forgets the highlight when the list changes", () => {
        const { input } = setup();
        key(input, "ArrowDown");
        act(() => {
            found.list = [{ _id: "b1", title: "Something else" }];
            fireEvent.change(input, { target: { value: "some" } });
        });
        expect(options()[0].getAttribute("aria-selected")).toBe("false");
    });

    it("does not crash without onSearch or onPick", () => {
        render(<SuggestSearch value="ham" onChange={() => { }} label="x" />);
        const input = screen.getByRole("combobox");
        fireEvent.focus(input);
        key(input, "ArrowDown");
        key(input, "Enter");
        fireEvent.submit(screen.getByRole("search"));
    });
});