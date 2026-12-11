// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, within } from "@testing-library/react";
import ShopFilters from "./ShopFilters";
import { CATEGORIES } from "@/constants";

afterEach(cleanup);

const none = { page: 1, q: "", category: "", sort: "", inStock: false };
const show = (state = {}, onChange = vi.fn()) => {
    render(<ShopFilters state={{ ...none, ...state }} onChange={onChange} />);
    return onChange;
};

describe("ShopFilters", () => {
    it("has an All chip and one chip for every category", () => {
        show();
        const group = screen.getByRole("group", { name: "Category" });
        expect(within(group).getAllByRole("button").map((b) => b.textContent)).toEqual(["All", ...CATEGORIES]);
    });

    it("marks All as pressed when no category is chosen, and the chosen category otherwise", () => {
        show();
        expect(screen.getByRole("button", { name: "All" }).getAttribute("aria-pressed")).toBe("true");
        expect(screen.getByRole("button", { name: "Fantasy" }).getAttribute("aria-pressed")).toBe("false");
        cleanup();
        show({ category: "Fantasy" });
        expect(screen.getByRole("button", { name: "All" }).getAttribute("aria-pressed")).toBe("false");
        expect(screen.getByRole("button", { name: "Fantasy" }).getAttribute("aria-pressed")).toBe("true");
    });

    it("reports the category that was picked, and an empty one for All", () => {
        const onChange = show({ category: "Fantasy" });
        fireEvent.click(screen.getByRole("button", { name: "Horror" }));
        fireEvent.click(screen.getByRole("button", { name: "All" }));
        expect(onChange.mock.calls).toEqual([[{ category: "Horror" }], [{ category: "" }]]);
    });

    it("switches In stock only on and off", () => {
        const onChange = show();
        fireEvent.click(screen.getByRole("button", { name: "In stock only" }));
        expect(onChange).toHaveBeenLastCalledWith({ inStock: true });
        cleanup();
        const again = show({ inStock: true });
        const button = screen.getByRole("button", { name: "In stock only" });
        expect(button.getAttribute("aria-pressed")).toBe("true");
        fireEvent.click(button);
        expect(again).toHaveBeenCalledWith({ inStock: false });
    });

    it("offers four sorts, and shows Newest while none is chosen", () => {
        show();
        const select = screen.getByRole("combobox", { name: "Sort" });
        expect([...select.options].map((o) => o.textContent)).toEqual(["Newest", "Title A to Z", "Price: low to high", "Price: high to low"]);
        expect(select.value).toBe("newest");
    });

    it("offers Best match, and shows it, while there is a search", () => {
        show({ q: "hobbit" });
        const select = screen.getByRole("combobox", { name: "Sort" });
        expect(select.options[0].textContent).toBe("Best match");
        expect(select.value).toBe("relevance");
    });

    it("shows the chosen sort and reports a new one", () => {
        const onChange = show({ sort: "price_asc" });
        const select = screen.getByRole("combobox", { name: "Sort" });
        expect(select.value).toBe("price_asc");
        fireEvent.change(select, { target: { value: "price_desc" } });
        expect(onChange).toHaveBeenCalledWith({ sort: "price_desc" });
    });
});