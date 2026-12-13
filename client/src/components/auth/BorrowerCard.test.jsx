// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import BorrowerCard from "./BorrowerCard";

// jsdom has no AnimationEvent, and React only listens for animationend when the browser has one.
// This runs before React is imported.
vi.hoisted(() => {
    window.AnimationEvent ??= window.Event;
});

afterEach(cleanup);

describe("BorrowerCard", () => {
    it("has the header strip, the title, the line under it and the form inside", () => {
        render(
            <BorrowerCard title="Log in" titleId="t" sub="Sign the card.">
                <p>the form</p>
            </BorrowerCard>,
        );
        expect(screen.getByText("Borrower's card")).toBeTruthy();
        expect(screen.getByRole("heading", { level: 2, name: "Log in" }).id).toBe("t");
        expect(screen.getByText("Sign the card.")).toBeTruthy();
        expect(screen.getByText("the form")).toBeTruthy();
    });

    it("has no stamp unless one is given, and stamps it only when stamped", () => {
        const { container, rerender } = render(<BorrowerCard title="Log in" sub="x" />);
        expect(container.querySelector(".card-stamp")).toBeNull();
        rerender(<BorrowerCard title="Log in" sub="x" stamp="Welcome back" />);
        const stamp = container.querySelector(".card-stamp");
        expect(stamp.textContent).toBe("Welcome back");
        expect(stamp.getAttribute("aria-hidden")).toBe("true");
        expect(stamp.className).not.toContain("card-stamp-on");
        rerender(<BorrowerCard title="Log in" sub="x" stamp="Welcome back" stamped />);
        expect(container.querySelector(".card-stamp").className).toContain("card-stamp-on");
    });

    it("shakes while asked to, and says when the shake is over", () => {
        const onShakeEnd = vi.fn();
        const { container, rerender } = render(<BorrowerCard title="Log in" sub="x" shake={false} onShakeEnd={onShakeEnd} />);
        const card = container.firstChild.firstChild; // the card inside the shadow wrapper
        expect(card.className).not.toContain("shake");
        rerender(<BorrowerCard title="Log in" sub="x" shake onShakeEnd={onShakeEnd} />);
        expect(card.className).toContain("shake");
        fireEvent.animationEnd(card);
        expect(onShakeEnd).toHaveBeenCalledTimes(1);
    });

    it("ignores the end of an animation that belongs to something inside the card", () => {
        const onShakeEnd = vi.fn();
        render(
            <BorrowerCard title="Log in" sub="x" shake onShakeEnd={onShakeEnd}>
                <button>inner</button>
            </BorrowerCard>,
        );
        fireEvent.animationEnd(screen.getByRole("button", { name: "inner" }));
        expect(onShakeEnd).not.toHaveBeenCalled();
    });
});