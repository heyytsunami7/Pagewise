import { seededRandom } from "./seededRandom";

// Torn paper edges (the Pagewise spec's tearBuild). A tear is a few stacked sheets of paper with
// ragged edges, drawn in an SVG that is TEAR_WIDTH x TEAR_HEIGHT and stretched to fit.
export const TEAR_WIDTH = 1200;
export const TEAR_HEIGHT = 84;
const MIDLINE = 40; // the edge wobbles around this height

/**
 * layers: sheet names from back to front, e.g. ["peach", "apricot", "paper"].
 * seed: the same seed always gives the same edge (see seededRandom).
 * side: "top" fills the sheet upwards to y=0, "bottom" fills it downwards to the bottom.
 * Returns one entry per sheet: { name, move, shadow, rim, sheet }. shadow, rim and sheet are SVG
 * path strings (a soft shadow, a pale paper-fibre rim, and the sheet itself); move is how far
 * the sheet slides when the tear "opens" on scroll.
 */
export function buildTear({ layers, seed, side }) {
    const top = side === "top";
    const dir = top ? 1 : -1;
    const count = layers.length;

    return layers.map((name, i) => {
        const random = seededRandom(seed + i * 17);
        const back = (count - 1 - i) * 11;
        const points = [];
        let x = 0;
        for (; ;) {
            const px = Math.min(x, TEAR_WIDTH);
            const wobble = Math.sin(px / 130 + i * 2) * 7 + Math.sin(px / 41) * 3 + random() * 11;
            points.push([px, MIDLINE + wobble + dir * back]);
            if (px >= TEAR_WIDTH) break;
            x += 2.5 + random() * 8;
        }

        const path = (dy) =>
            points.map(([px, py], k) => `${k ? "L" : "M"}${px.toFixed(1)} ${(py + dy).toFixed(1)}`).join(" ") +
            (top ? " L1200 0 L0 0Z" : ` L1200 ${TEAR_HEIGHT} L0 ${TEAR_HEIGHT}Z`);

        return {
            name,
            move: Number((dir * back * 0.9).toFixed(1)) || 0, // || 0 turns -0 into 0
            shadow: path(dir * 3),
            rim: path(dir * 2.5),
            sheet: path(0),
        };
    });
}

/**
 * How far a tear has "opened", from 0 to 1, given where its middle sits on screen.
 * 0 while it is at the bottom of the window, 1 once it reaches the top, so tears part as you scroll past.
 */
export function tearOpenness(centerY, viewportHeight) {
    const progress = Math.max(0, Math.min(1, 1 - centerY / viewportHeight));
    return Number(progress.toFixed(3));
}