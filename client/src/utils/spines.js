import { seededRandom } from "./seededRandom";

// The shelf of book spines above the footer (spec 7.5): many narrow coloured books of random
// height, a few of them leaning. The same seed always gives the same shelf.
const COLORS = ["#ff5a36", "#0b0b0b", "#ffd2c4", "#efe9df", "#2a2a2a", "#faf8f5", "#c93d1c", "#ffffff"];
const DARK_COLORS = ["#ff5a36", "#0b0b0b", "#2a2a2a", "#c93d1c"];

// The two thin bands near the top and bottom of a spine: light on dark spines, dark on light ones.
export function spineBackground(color) {
    const band = DARK_COLORS.includes(color) ? "rgba(255,255,255,.55)" : "rgba(11,11,11,.4)";
    return `linear-gradient(transparent 10%,${band} 10% 13%,transparent 13% 84%,${band} 84% 87%,transparent 87%),${color}`;
}

/**
 * Returns `count` spines: { width, height, color, background, lean }.
 * width and height are in px. lean is null, or { degrees } for a spine that leans over.
 */
export function buildSpines({ seed = 11, count = 72 } = {}) {
    const random = seededRandom(seed);
    return Array.from({ length: count }, () => {
        const width = 20 + Math.floor(random() * 26);
        const height = 84 + Math.floor(random() * 92);
        const color = COLORS[Math.floor(random() * COLORS.length)];
        const leans = random() < 0.07;
        return {
            width,
            height,
            color,
            background: spineBackground(color),
            lean: leans ? { degrees: Number((6 + random() * 7).toFixed(1)) } : null,
        };
    });
}