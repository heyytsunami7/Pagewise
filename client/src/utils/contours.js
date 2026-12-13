import { seededRandom } from "./seededRandom";

// Contour lines: wobbly concentric rings, like a topographic map (the spec's `contours`).
// Each ring is one closed SVG path; the rings are drawn in an SVG of the given width and height.
const POINTS_PER_RING = 72;
const RING_SPACING = 42;

/**
 * seed: the same seed always draws the same rings (see seededRandom).
 * centers: [x, y, ringCount] for each group of rings.
 * Returns an array of SVG path strings, one per ring.
 */
export function buildContours({ seed, centers }) {
    const random = seededRandom(seed);
    const paths = [];

    for (const [cx, cy, rings] of centers) {
        // three random phases make each group of rings wobble differently
        const phase = [random() * 6, random() * 6, random() * 6];
        for (let k = 1; k <= rings; k++) {
            const radius = k * RING_SPACING;
            const points = [];
            for (let i = 0; i <= POINTS_PER_RING; i++) {
                const t = (i / POINTS_PER_RING) * Math.PI * 2;
                const wobble =
                    1 +
                    0.16 * Math.sin(3 * t + phase[0]) +
                    0.1 * Math.sin(5 * t + phase[1] + k * 0.25) +
                    0.06 * Math.sin(7 * t + phase[2]);
                const x = cx + Math.cos(t) * radius * wobble * 1.35;
                const y = cy + Math.sin(t) * radius * wobble;
                points.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
            }
            paths.push(`M${points.join("L")}Z`);
        }
    }
    return paths;
}

// The two places the design uses contour lines (spec section 7.4). They are drawn in an SVG of
// width x height with preserveAspectRatio="xMidYMid slice".
export const HERO_CONTOURS = {
    seed: 53,
    width: 1440,
    height: 900,
    centers: [
        [1260, 110, 12],
        [80, 700, 10],
        [760, -40, 7],
    ],
};

export const FOOTER_CONTOURS = {
    seed: 29,
    width: 1440,
    height: 760,
    centers: [
        [140, 160, 10],
        [1300, 520, 11],
        [700, 780, 8],
        [1420, 60, 7],
        [-40, 620, 7],
    ],
};


// Behind the login and sign-up pages (Login v8).
export const AUTH_CONTOURS = {
    seed: 71,
    width: 1440,
    height: 900,
    centers: [
        [1300, 140, 12],
        [120, 760, 10],
        [700, 980, 8],
    ],
};