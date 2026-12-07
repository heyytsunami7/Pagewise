import { useMemo } from "react";
import { buildSpines } from "@/utils/spines";

/**
 * The shelf of book spines above the footer (spec 5.14): 72 coloured spines on a wooden plank.
 * Purely decorative, so it is hidden from screen readers.
 */
export default function SpineShelf({ seed, count }) {
    const spines = useMemo(() => buildSpines({ seed, count }), [seed, count]);

    return (
        <div aria-hidden="true" className="relative z-[3] mt-[10px]">
            <div className="flex h-[190px] items-end justify-center gap-[3px] overflow-hidden px-3">
                {spines.map(({ width, height, background, lean }, i) => (
                    <i
                        key={i}
                        className="block flex-none rounded-t-[3px] border-2 border-b-0 border-ink"
                        style={{
                            width,
                            height,
                            background,
                            // a leaning spine tips over from its bottom-left corner and takes up a little extra room
                            ...(lean && { transform: `rotate(${lean.degrees}deg)`, transformOrigin: "bottom left", marginRight: 14 }),
                        }}
                    />
                ))}
            </div>
            <div className="plank m-0 h-[26px] border-x-0" />
        </div>
    );
}