// @vitest-environment jsdom
import { describe, it, expect, vi, beforeAll, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, within } from "@testing-library/react";
import FilterDrawer from "./FilterDrawer";

// jsdom has no <dialog> behaviour, so the test plays the browser's part.
beforeAll(() => {
    HTMLDialogElement.prototype.showModal = function showModal() {
        this.setAttribute("open", "");
    };
    HTMLDialogElement.prototype.close = function close() {
        this.removeAttribute("open");
        this.dispatchEvent(new Event("close"));
    };
});
afterEach(cleanup);

const none = { page: 1, q: "", category: "", sort: "", inStock: false };
const show = (state = {}, total = 42, onChange = vi.fn()) => {
    render(<FilterDrawer state={{ ...none, ...state }} onChange={onChange} total={total} />);
    return onChange;
};
const dialogOf = () => document.querySelector("dialog");
const openIt = () => fireEvent.click(screen.getByRole("button", { name: /^Filters/ }));

describe("FilterDrawer", () => {
    it("is a Filters button that is closed to begin with, with no filter controls on the page", () => {
        show();
        expect(screen.getByRole("button", { name: "Filters" }).getAttribute("aria-haspopup")).toBe("dialog");
        expect(dialogOf().open).toBe(false);
        expect(screen.queryByRole("button", { name: "In stock only" })).toBeNull();
    });

    it("is only for small screens", () => {
        show();
        expect(dialogOf().parentElement.className).toContain("hidden");
        expect(dialogOf().parentElement.className).toContain("lt700:block");
    });

    it("shows how many filters are on", () => {
        show({ category: "Fantasy", inStock: true, sort: "title" });
        expect(screen.getByRole("button", { name: /^Filters/ }).textContent).toBe("Filters3");
        expect(screen.getByLabelText("3 on")).toBeTruthy();
        cleanup();
        show();
        expect(screen.queryByLabelText(/on$/)).toBeNull();
    });

    it("opens a drawer titled Filters with the same controls, one under another", () => {
        show();
        openIt();
        const drawer = within(dialogOf());
        expect(dialogOf().open).toBe(true);
        expect(drawer.getByRole("heading", { name: "Filters" })).toBeTruthy();
        expect(drawer.getByRole("group", { name: "Category" })).toBeTruthy();
        expect(drawer.getByRole("button", { name: "In stock only" })).toBeTruthy();
        expect(drawer.getByRole("combobox", { name: "Sort" })).toBeTruthy();
        expect(dialogOf().getAttribute("aria-labelledby")).toBe("filters-title");
    });

    it("reports a choice made in the drawer, and stays open", () => {
        const onChange = show();
        openIt();
        fireEvent.click(within(dialogOf()).getByRole("button", { name: "Horror" }));
        expect(onChange).toHaveBeenCalledWith({ category: "Horror" });
        expect(dialogOf().open).toBe(true);
    });

    it("says how many books it will show, and closes on that button", () => {
        show({}, 42);
        openIt();
        fireEvent.click(within(dialogOf()).getByRole("button", { name: "Show 42 books" }));
        expect(dialogOf().open).toBe(false);
        expect(screen.queryByRole("heading", { name: "Filters" })).toBeNull();
    });

    it("says 1 book for one, and just Show books when the count is not known", () => {
        show({}, 1);
        openIt();
        expect(within(dialogOf()).getByRole("button", { name: "Show 1 book" })).toBeTruthy();
        cleanup();
        render(<FilterDrawer state={none} onChange={vi.fn()} />); // no total: the page is still loading
        openIt();
        expect(within(dialogOf()).getByRole("button", { name: "Show books" })).toBeTruthy();
    });

    it("clears every filter at once, and is switched off when none are on", () => {
        const onChange = show({ category: "Fantasy", inStock: true, sort: "price_asc" });
        openIt();
        fireEvent.click(within(dialogOf()).getByRole("button", { name: "Clear all" }));
        expect(onChange).toHaveBeenCalledWith({ category: "", inStock: false, sort: "" });
        cleanup();
        show();
        openIt();
        expect(within(dialogOf()).getByRole("button", { name: "Clear all" }).disabled).toBe(true);
    });

    it("closes with the × button, with Escape (the browser's close event) and on a backdrop click", () => {
        show();
        openIt();
        fireEvent.click(screen.getByRole("button", { name: "Close filters" }));
        expect(dialogOf().open).toBe(false);

        openIt();
        fireEvent(dialogOf(), new Event("close"));
        expect(screen.queryByRole("heading", { name: "Filters" })).toBeNull();

        openIt();
        fireEvent.click(within(dialogOf()).getByRole("heading", { name: "Filters" })); // inside: stays open
        expect(dialogOf().open).toBe(true);
        fireEvent.click(dialogOf()); // the backdrop
        expect(dialogOf().open).toBe(false);
    });
});