// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { flyToCart, FLY_MS, BUMP_MS } from "./flyToCart";

let target;
let source;
let animation;

const rect = (left, top, width, height) => ({ left, top, width, height, right: left + width, bottom: top + height });

beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = "";
    target = document.createElement("button");
    target.setAttribute("data-cart-button", "");
    target.getBoundingClientRect = () => rect(900, 10, 46, 46);
    document.body.appendChild(target);

    source = document.createElement("img");
    source.id = "cover";
    source.getBoundingClientRect = () => rect(100, 300, 200, 300);
    animation = { resolve: null, finished: null };
    animation.finished = new Promise((resolve) => (animation.resolve = resolve));
    // jsdom cannot animate: record what was asked and let the test finish it
    HTMLElement.prototype.animate = vi.fn(() => animation);
    document.body.appendChild(source);
    window.matchMedia = vi.fn(() => ({ matches: false }));
});
afterEach(() => {
    delete HTMLElement.prototype.animate;
    vi.useRealTimers();
});

const clones = () => [...document.body.children].filter((el) => el !== target && el !== source);

describe("flyToCart", () => {
    it("puts a copy of the cover on top of the page, where the cover was", () => {
        flyToCart(source);
        const [clone] = clones();
        expect(clone).toBeTruthy();
        expect(clone.style.position).toBe("fixed");
        expect(clone.style.zIndex).toBe("400");
        expect(clone.style.left).toBe("100px");
        expect(clone.style.top).toBe("300px");
        expect(clone.style.width).toBe("200px");
        expect(clone.style.pointerEvents).toBe("none");
        expect(clone.getAttribute("aria-hidden")).toBe("true");
        expect(clone.id).toBe("");
    });

    it("flies it in an arc to the middle of the cart button, over 760 ms", () => {
        flyToCart(source);
        const [frames, options] = HTMLElement.prototype.animate.mock.calls[0];
        // cover centre (200, 450), button centre (923, 33): dx 723, dy -417
        expect(frames[2].transform).toBe("translate(723px,-417px) scale(.1) rotate(-24deg)");
        expect(frames[2].opacity).toBe(0.3);
        expect(frames[1].transform).toBe("translate(361.5px,-278.5px) scale(.5) rotate(-10deg)");
        expect(frames[1].offset).toBe(0.5);
        expect(options).toEqual({ duration: FLY_MS, easing: "cubic-bezier(.5,0,.7,.4)" });
    });

    it("removes the copy when it lands, then bumps the cart button for a moment", async () => {
        const flight = flyToCart(source);
        expect(clones()).toHaveLength(1);
        animation.resolve();
        await flight;
        expect(clones()).toHaveLength(0);
        expect(target.classList.contains("bump")).toBe(true);
        vi.advanceTimersByTime(BUMP_MS);
        expect(target.classList.contains("bump")).toBe(false);
    });

    it("cleans up even if the animation is cancelled", async () => {
        animation.finished = Promise.reject(new Error("cancelled"));
        animation.finished.catch(() => { });
        await flyToCart(source);
        expect(clones()).toHaveLength(0);
    });

    it("does nothing for people who prefer reduced motion", async () => {
        window.matchMedia = vi.fn(() => ({ matches: true }));
        await flyToCart(source);
        expect(clones()).toHaveLength(0);
        expect(HTMLElement.prototype.animate).not.toHaveBeenCalled();
        expect(target.classList.contains("bump")).toBe(false);
    });

    it("does nothing without a cover, without a cart button, or in a browser that cannot animate", async () => {
        await flyToCart(null);
        target.remove();
        await flyToCart(source);
        document.body.appendChild(target);
        delete HTMLElement.prototype.animate;
        await flyToCart(source);
        expect(clones()).toHaveLength(0);
    });
});