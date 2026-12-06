import { useEffect, useMemo, useRef } from "react";
import { buildTear, tearOpenness, TEAR_WIDTH, TEAR_HEIGHT } from "@/utils/tornEdge";
import { cn } from "@/lib/utils";

// Full class names, so Tailwind can see them. These are the sheet colours the design uses.
const SHEET_FILL = {
    paper: "fill-paper",
    peach: "fill-peach",
    butter: "fill-butter",
    apricot: "fill-apricot",
    acc: "fill-acc",
    tint: "fill-tint",
};

/**
 * Torn paper between two sections. Put it inside a `relative` section:
 *   <TornEdge side="bottom" layers={["peach", "apricot", "paper"]} seed={5} />
 * side: "top" hangs from the section's top edge, "bottom" from its bottom edge.
 * layers: sheets from back to front. seed: the same seed always draws the same tear.
 * As the page scrolls, the sheets slide apart a little ("the tear opens").
 */
export default function TornEdge({ layers, seed, side, className }) {
    const key = layers.join(",");
    const sheets = useMemo(() => buildTear({ layers: key.split(","), seed, side }), [key, seed, side]);
    const svg = useRef(null);

    // Keep --op (0 to 1) up to date: how far this tear has scrolled up the window.
    useEffect(() => {
        const el = svg.current;
        let frame = 0;
        const update = () => {
            frame = 0;
            const { top, height } = el.getBoundingClientRect();
            el.style.setProperty("--op", tearOpenness(top + height / 2, window.innerHeight));
        };
        // At most one update per frame, however fast the scroll events arrive.
        const schedule = () => {
            if (!frame) frame = requestAnimationFrame(update);
        };
        update();
        window.addEventListener("scroll", schedule, { passive: true });
        window.addEventListener("resize", schedule);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("scroll", schedule);
            window.removeEventListener("resize", schedule);
        };
    }, []);

    return (
        <svg
            ref={svg}
            viewBox={`0 0 ${TEAR_WIDTH} ${TEAR_HEIGHT}`}
            preserveAspectRatio="none"
            aria-hidden="true"
            className={cn(
                "pointer-events-none absolute left-0 z-[4] block h-[84px] w-full overflow-visible",
                side === "top" ? "top-[-1px]" : "bottom-[-1px]",
                className,
            )}
        >
            {sheets.map(({ name, move, shadow, rim, sheet }, i) => (
                // --op slides each sheet by its `move`
                <g key={`${name}-${i}`} style={{ transform: `translateY(calc(var(--op, 0) * ${move}px))` }}>
                    <path d={shadow} className="fill-black/20 dark:fill-black/[.55]" style={{ filter: "blur(2px)" }} />
                    <path d={rim} className="fill-rim" />
                    <path d={sheet} className={SHEET_FILL[name]} />
                </g>
            ))}
        </svg>
    );
}