// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import HeroFan from "./HeroFan";

const fetched = vi.hoisted(() => ({ calls: [], data: null }));
vi.mock("@/hooks/useFetch", () => ({
    useFetch: (path, query) => {
        fetched.calls.push({ path, query });
        return { data: fetched.data, error: null, loading: !fetched.data };
    },
}));

afterEach(() => {
    cleanup();
    fetched.calls = [];
    fetched.data = null;
});

const book = (n) => ({
    _id: `65a1b2c3d4e5f60718293a0${n}`,
    title: `Book ${n}`,
    authors: ["An Author"],
    pricePaise: 44900 + n * 100,
    stock: 10,
});
const show = (count) => {
    fetched.data = { books: Array.from({ length: count }, (_, i) => book(i + 1)) };
    return render(
        <MemoryRouter>
            <HeroFan />
        </MemoryRouter>,
    );
};

describe("HeroFan", () => {
    it("asks for five featured books", () => {
        show(5);
        expect(fetched.calls[0]).toEqual({ path: "/books/featured", query: { limit: 5 } });
    });

    it("shows nothing while loading, or when there are no featured books", () => {
        const { container } = render(
            <MemoryRouter>
                <HeroFan />
            </MemoryRouter>,
        );
        expect(container.firstChild).toBeNull();
        cleanup();
        expect(show(0).container.firstChild).toBeNull();
    });

    it("makes each cover a link to its book, named by title and price", () => {
        show(5);
        const links = screen.getAllByRole("link");
        expect(links).toHaveLength(5);
        expect(links[0].getAttribute("aria-label")).toBe("Book 1, ₹450");
        expect(links[0].getAttribute("href")).toBe("/book/65a1b2c3d4e5f60718293a01");
    });

    it("tips the covers from -22 to +22 degrees and sinks the outer ones", () => {
        show(5);
        const styles = screen.getAllByRole("link").map((link) => [link.style.getPropertyValue("--r"), link.style.getPropertyValue("--y"), link.style.zIndex]);
        expect(styles).toEqual([
            ["-22deg", "70px", "1"],
            ["-11deg", "24px", "2"],
            ["0deg", "0px", "5"],
            ["11deg", "24px", "2"],
            ["22deg", "70px", "1"],
        ]);
    });

    it("puts the Staff pick stamp and the price sticker on the middle cover only", () => {
        const { container } = show(5);
        const links = screen.getAllByRole("link");
        expect(container.querySelectorAll(".rstamp")).toHaveLength(1);
        expect(links[2].querySelector(".rstamp").textContent).toBe("Staff pick");
        expect(container.querySelectorAll(".pst")).toHaveLength(1);
        expect(links[2].querySelector(".pst").textContent).toBe("₹452");
    });

    it("has a tag with the title and price for the hover", () => {
        show(5);
        expect(screen.getByText("Book 3 · ₹452 · View →")).toBeTruthy();
    });

    it("still makes a sensible fan from fewer books", () => {
        const { container } = show(3);
        const rotations = screen.getAllByRole("link").map((link) => link.style.getPropertyValue("--r"));
        expect(rotations).toEqual(["-11deg", "0deg", "11deg"]);
        expect(container.querySelectorAll(".rstamp")).toHaveLength(1);
        cleanup();
        const one = show(1);
        expect(one.container.querySelectorAll(".rstamp")).toHaveLength(1);
    });

    it("gives the covers different washi tape", () => {
        const { container } = show(5);
        expect([...container.querySelectorAll(".washi")].map((tape) => tape.className)).toEqual([
            "washi",
            "washi washi-2",
            "washi washi-3",
            "washi washi-2",
            "washi",
        ]);
    });
});