// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import HelpPage from "./HelpPage";
import { HELP_PAGES } from "./helpPages";

afterEach(cleanup);

describe("HelpPage", () => {
    it("shows the title, the intro and every section of each page", () => {
        for (const [page, { title, intro, sections }] of Object.entries(HELP_PAGES)) {
            render(<HelpPage page={page} />);
            expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(title);
            expect(screen.getByText(intro)).toBeTruthy();
            expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(sections.map((s) => s.heading));
            expect(document.title).toBe(`${title} | Pagewise`);
            cleanup();
        }
    });

    it("quotes the real shipping prices, not made-up ones", () => {
        render(<HelpPage page="shipping" />);
        expect(screen.getByText(/free on orders over ₹999\. Below that it is a flat ₹49/)).toBeTruthy();
    });

    it("links the contact page to the project's GitHub issues, and only that page", () => {
        render(<HelpPage page="contact" />);
        const link = screen.getByRole("link", { name: /Open an issue on GitHub/ });
        expect(link.getAttribute("href")).toBe("https://github.com/heyytsunami7/Mern-Book-Store/issues");
        expect(link.getAttribute("rel")).toBe("noreferrer");
        cleanup();
        render(<HelpPage page="returns" />);
        expect(screen.queryByRole("link")).toBeNull();
    });
});
