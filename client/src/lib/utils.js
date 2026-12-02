import { clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// tailwind-merge must know our own utility names (rounded-pill, shadow-hard),
// otherwise it can't tell they replace rounded-md or shadow-lg.
const twMerge = extendTailwindMerge({
    extend: {
        classGroups: {
            rounded: [{ rounded: ["pill"] }],
            shadow: [{ shadow: ["hard", "hard-sm", "hard-lg"] }],
        },
    },
});

// Joins class names and lets the last conflicting one win: cn("px-2", cond && "px-4") gives "px-4".
export function cn(...inputs) {
    return twMerge(clsx(inputs));
}