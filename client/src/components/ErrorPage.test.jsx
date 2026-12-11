// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { createMemoryRouter, RouterProvider, MemoryRouter } from "react-router-dom";
import ErrorPage from "./ErrorPage";
import NotFound from "./NotFound";
import { ApiError } from "@/api/client";

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

// A page that fails with `error`, shown through ErrorPage like in the real app.
// (It throws while rendering, as a loader would: either way the route's errorElement gets the error.
// A real loader needs the browser's Request, which jsdom cannot build.)
function showFailure(error) {
    vi.spyOn(console, "error").mockImplementation(() => { }); // react-router and React log the error they catch
    const Boom = () => {
        throw error;
    };
    const router = createMemoryRouter([{ path: "/", element: <Boom />, errorElement: <ErrorPage /> }]);
    return render(<RouterProvider router={router} />);
}

describe("NotFound", () => {
    it("says the page is missing and offers the shop and home", () => {
        render(
            <MemoryRouter>
                <NotFound />
            </MemoryRouter>,
        );
        expect(screen.getByText("Page not found")).toBeTruthy();
        expect(screen.getByRole("link", { name: "Browse the shop" }).getAttribute("href")).toBe("/shop");
        expect(screen.getByRole("link", { name: "Home" }).getAttribute("href")).toBe("/");
    });

    it("sets the tab title", () => {
        render(
            <MemoryRouter>
                <NotFound />
            </MemoryRouter>,
        );
        expect(document.title).toBe("Page not found | Pagewise");
    });
});

describe("ErrorPage", () => {
    it("shows the missing-book page when the book loader answers 404", async () => {
        showFailure(new ApiError("Book not found", { status: 404, code: "NOT_FOUND" }));
        expect(await screen.findByText("Book not found")).toBeTruthy();
        expect(screen.getByText("That book isn't on our shelves.")).toBeTruthy();
    });

    it("shows the missing-page page for an address no route matches", async () => {
        vi.spyOn(console, "error").mockImplementation(() => { });
        const router = createMemoryRouter([{ path: "/", element: <p>fine</p>, errorElement: <ErrorPage /> }], {
            initialEntries: ["/nowhere"],
        });
        render(<RouterProvider router={router} />);
        expect(await screen.findByText("Page not found")).toBeTruthy();
    });

    it("shows the error's message with a Try again button for other failures", async () => {
        showFailure(new ApiError("Cannot reach the server. Check your connection and try again."));
        expect(await screen.findByRole("alert")).toBeTruthy();
        expect(screen.getByText("Cannot reach the server. Check your connection and try again.")).toBeTruthy();
        expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
    });

    it("has a plain message when the error carries none", async () => {
        showFailure({});
        expect(await screen.findByText("An unexpected error happened.")).toBeTruthy();
    });
});