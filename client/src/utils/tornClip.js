/**
 * A ragged edge for a box, as a CSS clip-path (the spec's tornClip). n+1 points run along the
 * "bottom" or "left" edge, each pushed in by 1 to 1+amp pixels, so the edge looks torn off a pad.
 * The same seed always gives the same edge. Put the result in style={{ clipPath }}.
 *   tornClip({ side: "left", seed: 23, amp: 9, n: 44 })
 */
export function tornClip({ side, seed, amp = 6, n = 26 }) {
    let state = seed;
    const random = () => (state = (state * 9301 + 49297) % 233280) / 233280;
    const points = [];
    for (let i = 0; i <= n; i++) {
        const along = ((i / n) * 100).toFixed(2);
        const inset = (1 + random() * amp).toFixed(1);
        points.push(side === "bottom" ? `${along}% calc(100% - ${inset}px)` : `${inset}px ${along}%`);
    }
    points.reverse();
    return side === "bottom" ? `polygon(0 0,100% 0,${points.join(",")})` : `polygon(100% 0,100% 100%,${points.join(",")})`;
}

/**
 * The receipt's zig-zag bottom edge (the spec's zig): 26 teeth, each 9px deep, as a clip-path.
 */
export const ZIGZAG_CLIP = (() => {
    const teeth = 26;
    const points = [];
    for (let i = teeth; i >= 0; i--) points.push(`${((i / teeth) * 100).toFixed(2)}% ${i % 2 ? "100%" : "calc(100% - 9px)"}`);
    return `polygon(0 0,100% 0,${points.join(",")})`;
})();