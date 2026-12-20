// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Footer from "./Footer";

afterEach(cleanup);

const show = (props) =>
    render(
        <MemoryRouter>
            <Footer {...props} />
        </MemoryRouter>,
    );

describe("Footer", () => {
    it("is the page's contentinfo landmark, with the logo as a link home", () => {
        show();
        const footer = screen.getByRole("contentinfo");
        expect(within(footer).getByRole("link", { name: "Pagewise home" }).getAttribute("href")).toBe("/");
    });

    it("has the Shop links, which jump to the home page sections", () => {
        show();
        const hrefs = ["Trending", "New arrivals", "Best sellers"].map((name) => screen.getByRole("link", { name }).getAttribute("href"));
        expect(hrefs).toEqual(["/#trending", "/#new", "/#best"]);
    });

    it("has the column headings and the Help links", () => {
        show();
        expect(screen.getAllByRole("heading", { level: 4 }).map((h) => h.textContent)).toEqual(["Shop", "Help", "Book news"]);
        const hrefs = ["Shipping", "Returns", "Contact us"].map((name) => screen.getByRole("link", { name }).getAttribute("href"));
        expect(hrefs).toEqual(["/shipping", "/returns", "/contact"]);
    });

    it("shows this year's copyright and the closing folio", () => {
        show();
        expect(screen.getByText(`© ${new Date().getFullYear()} Pagewise.`)).toBeTruthy();
        expect(screen.getByText("— the end —")).toBeTruthy();
    });

    it("hands onSubscribe to the email ticket", () => {
        show({ onSubscribe: () => Promise.resolve() });
        expect(screen.getByRole("button", { name: "Join" }).disabled).toBe(false);
        cleanup();
        show();
        expect(screen.getByRole("button", { name: "Join" }).disabled).toBe(true);
    });
});