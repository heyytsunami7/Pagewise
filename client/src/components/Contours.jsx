import { useMemo } from "react";
import { buildContours } from "@/utils/contours";
import { cn } from "@/lib/utils";

// "ink" lines for light sections, "cream" lines for dark ones. Opacity and width are the spec's.
const TONE = { ink: "stroke-ink/[.09]", cream: "stroke-c/[.11]" };

/**
 * Faint topographic rings behind a section. Put it inside a `relative` section and pass a preset:
 *   <Contours preset={HERO_CONTOURS} className="-z-10" />            (hero: the section also needs `isolate`)
 *   <Contours preset={FOOTER_CONTOURS} tone="cream" className="z-[1]" />
 */
export default function Contours({ preset, tone = "ink", className }) {
    const { seed, width, height, centers } = preset;
    const paths = useMemo(() => buildContours({ seed, centers }), [seed, centers]);

    return (
        <svg
            viewBox={`0 0 ${width} ${height}`}
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
            className={cn("pointer-events-none absolute inset-0 h-full w-full", className)}
            style={{ filter: "url(#rough)" }}
        >
            <g fill="none" strokeWidth="1.2" className={TONE[tone]}>
                {paths.map((d, i) => (
                    <path key={i} d={d} />
                ))}
            </g>
        </svg>
    );
}