import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

// Colours for the three kinds of section the heading can sit on (spec 5.4, 5.11, 8).
const TONES = {
    paper: { rule: "border-ink", chapter: "text-hot", title: "scrap text-k dark:text-ink", sub: "text-mute" },
    dark: { rule: "border-c/35", chapter: "text-acc", title: "scrap scrap-orange text-k", sub: "text-[#b9b3ab]" },
    cork: { rule: "border-k dark:border-ink", chapter: "text-k dark:text-ink", title: "scrap scrap-cream text-k", sub: "text-k dark:text-ink" },
};

/**
 * The heading at the top of a home page section: a "Chapter 4" label, the title on a scrap of torn
 * paper, an optional subtitle, and optionally a margin note and a "See more" link on the right.
 *   <SectionHeading
 *     chapter="Chapter 4"
 *     title={<>Best <em className="wavy">sellers</em></>}
 *     note={<MarginNote className="right-[22%] top-3">what everyone is reading</MarginNote>}
 *     more={{ to: "/shop", label: "See all books" }}
 *   />
 * tone: "paper" (default), "dark" for the dark trending section, "cork" for the reviews board.
 */
export default function SectionHeading({ chapter, title, sub, note, more, tone = "paper", className, children }) {
    const t = TONES[tone];

    return (
        <div className={cn("relative mb-[34px] flex flex-wrap items-end justify-between gap-4 border-b-2.5 pb-4", t.rule, className)}>
            <div>
                {chapter && (
                    <span
                        className={cn(
                            "mb-1.5 block font-serif text-[22px] font-semibold italic leading-[normal] tracking-[.02em]",
                            "before:mr-2.5 before:inline-block before:h-0.5 before:w-7 before:bg-current before:align-middle before:content-['']",
                            t.chapter,
                        )}
                    >
                        {chapter}
                    </span>
                )}
                <h2 className={cn("m-0 font-display text-[clamp(36px,5vw,62px)] font-black leading-none tracking-[-.035em]", t.title)}>
                    {title}
                </h2>
                {sub && <p className={cn("mt-2.5 max-w-[50ch] font-serif text-xl italic leading-[1.35]", t.sub)}>{sub}</p>}
            </div>
            {note}
            {more && (
                <Link
                    to={more.to}
                    className="border-b-2 border-ink font-mono text-[13px] font-bold uppercase leading-[normal] tracking-[.05em] text-ink transition-[letter-spacing,color,border-color] duration-200 hover:border-acc hover:tracking-[.09em] hover:text-acc"
                >
                    {more.label}
                </Link>
            )}
            {children}
        </div>
    );
}