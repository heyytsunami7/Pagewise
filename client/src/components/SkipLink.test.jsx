// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import SkipLink from "./SkipLink";

afterEach(cleanup);

describe("SkipLink", () => {
    it("is a link to the main part of the page", () => {
        render(<SkipLink />);
        expect(screen.getByRole("link", { name: "Skip to content" }).getAttribute("href")).toBe("#main");
    });

    it("is hidden from the eye until it has focus", () => {
        render(<SkipLink />);
        const link = screen.getByRole("link", { name: "Skip to content" });
        expect(link.className).toContain("sr-only");
        expect(link.className).toContain("focus:not-sr-only");
    });
});
