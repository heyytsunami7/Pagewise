// The add-to-cart flight (spec D1): a copy of the book's cover flies in an arc to the cart button,
// shrinking and turning, then the button gives a little bump (C6). Skipped for people who prefer
// reduced motion, and when the browser cannot animate, the cover is missing or the cart button is
// not on the page. Resolves when it is over; it never throws, because the book is in the cart
// whether the flight happens or not.
export const FLY_MS = 760;
export const BUMP_MS = 450;

export async function flyToCart(source) {
    const target = document.querySelector("[data-cart-button]");
    if (!source || !target || typeof source.animate !== "function") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    const from = source.getBoundingClientRect();
    const to = target.getBoundingClientRect();
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);

    const clone = source.cloneNode(true);
    clone.removeAttribute("id");
    clone.setAttribute("aria-hidden", "true");
    Object.assign(clone.style, {
        position: "fixed",
        left: `${from.left}px`,
        top: `${from.top}px`,
        width: `${from.width}px`,
        height: `${from.height}px`,
        margin: "0",
        zIndex: "400",
        pointerEvents: "none",
        boxShadow: "0 10px 24px rgba(0,0,0,.4)",
    });
    document.body.appendChild(clone);

    try {
        await clone.animate(
            [
                { transform: "translate(0,0) scale(1) rotate(0)", opacity: 1 },
                { transform: `translate(${dx * 0.5}px,${dy * 0.5 - 70}px) scale(.5) rotate(-10deg)`, offset: 0.5 },
                { transform: `translate(${dx}px,${dy}px) scale(.1) rotate(-24deg)`, opacity: 0.3 },
            ],
            { duration: FLY_MS, easing: "cubic-bezier(.5,0,.7,.4)" },
        ).finished;
    } catch {
        // cancelled (for example the page changed): nothing to clean up but the clone
    } finally {
        clone.remove();
    }

    target.classList.remove("bump");
    void target.offsetWidth; // restart the animation if the button is already bumping
    target.classList.add("bump");
    setTimeout(() => target.classList.remove("bump"), BUMP_MS);
}