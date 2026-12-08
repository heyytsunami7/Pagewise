// Generated covers for books that have no picture, or whose picture fails to load (spec 7.6):
// two riso inks on a paper colour, one of four shape compositions, and the title on top.
// This file only decides the look. The component that draws it comes next.

// [paper, text, shape A, shape B]. The six cover palettes from the spec.
export const PALETTES = [
    ["#ff5a36", "#0b0b0b", "#0b0b0b", "#ffd2c4"],
    ["#0b0b0b", "#faf8f5", "#ff5a36", "#faf8f5"],
    ["#faf8f5", "#0b0b0b", "#ff5a36", "#0b0b0b"],
    ["#ffd2c4", "#0b0b0b", "#ff5a36", "#0b0b0b"],
    ["#efe9df", "#0b0b0b", "#ff5a36", "#0b0b0b"],
    ["#1c1c1c", "#faf8f5", "#ff5a36", "#ffd2c4"],
];

// The four shape compositions, drawn on a 200 x 300 cover. `multiply` shapes blend into the
// ones under them like overprinted ink.
const COMPOSITIONS = [
    // sun and band
    (a, b) => [
        { tag: "circle", attrs: { cx: 125, cy: 105, r: 66, fill: a } },
        { tag: "rect", attrs: { x: 0, y: 150, width: 200, height: 34, fill: b }, multiply: true },
    ],
    // arches
    (a, b) => [
        { tag: "path", attrs: { d: "M10 190a90 90 0 0 1 180 0z", fill: a } },
        { tag: "path", attrs: { d: "M50 190a52 52 0 0 1 104 0z", fill: b }, multiply: true },
    ],
    // three stripes
    (a, b) => [
        { tag: "rect", attrs: { x: 26, y: 26, width: 36, height: 170, fill: a } },
        { tag: "rect", attrs: { x: 74, y: 26, width: 36, height: 170, fill: b }, multiply: true },
        { tag: "rect", attrs: { x: 122, y: 26, width: 36, height: 170, fill: a } },
    ],
    // ring and dot
    (a, b) => [
        { tag: "circle", attrs: { cx: 84, cy: 112, r: 56, fill: "none", stroke: a, strokeWidth: 14 } },
        { tag: "circle", attrs: { cx: 130, cy: 136, r: 44, fill: b }, multiply: true },
    ],
];

// A stable number for any id (a MongoDB id string, or a plain number). FNV-1a, 32 bits.
export function hashId(id) {
    const text = String(id);
    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) {
        hash ^= text.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
}

/**
 * The look of a book's placeholder cover: { paper, text, shapes }.
 * The same id always gets the same cover, so a book never changes its look between visits.
 */
export function placeholderCover(id) {
    const hash = hashId(id);
    const [paper, text, a, b] = PALETTES[hash % PALETTES.length];
    // the shape uses different bits of the hash, so palette and shape vary independently
    const shapes = COMPOSITIONS[(hash >>> 3) % COMPOSITIONS.length](a, b);
    return { paper, text, shapes };
}