import { cn } from "@/lib/utils";

// The three hand-drawn arrows the design uses. `first` puts the arrow before the words.
const ARROWS = {
    right: { viewBox: "0 0 62 34", d: "M2 26C16 8 38 4 56 16M56 16l-12-1M56 16l-4-11", first: false },
    left: { viewBox: "0 0 62 34", d: "M58 24C44 6 22 4 4 16M4 16l12-1M4 16l4-11", first: true },
    down: { viewBox: "0 0 62 40", d: "M58 4C40 4 18 14 8 34M8 34l2-12M8 34l12-5", first: false },
};

/**
 * A handwritten note in the margin with an arrow, like pencil on a page (spec 8).
 * It floats: put it inside a `relative` box and place it with className, e.g. "right-[20%] top-2".
 * Decorative, so it is hidden from screen readers, and it disappears on narrow screens.
 */
export default function MarginNote({ children, arrow = "right", className }) {
    const { viewBox, d, first } = ARROWS[arrow];
    const drawing = (
        <svg
            viewBox={viewBox}
            aria-hidden="true"
            className="h-[34px] w-[62px] overflow-visible fill-none stroke-current stroke-[2.6] [stroke-linecap:round] [stroke-linejoin:round]"
        >
            <path d={d} />
        </svg>
    );

    return (
        <span
            aria-hidden="true"
            className={cn(
                "pointer-events-none absolute flex -rotate-[5deg] items-center gap-1 whitespace-nowrap font-hand text-[23px] font-semibold leading-none text-hot lt900:hidden",
                className,
            )}
        >
            {first && drawing}
            {children}
            {!first && drawing}
        </span>
    );
}