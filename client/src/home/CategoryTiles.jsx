import { Link } from "react-router-dom";
import MarginNote from "@/components/MarginNote";
import SectionHeading from "@/components/SectionHeading";
import Skeleton from "@/components/ui/skeleton";
import { useFetch } from "@/hooks/useFetch";
import { withShopParams } from "@/utils/shopQuery";

// The tile colours (spec 5.5), used in turn. [background, text]
const COLOURS = [
    ["#ff5a36", "#0b0b0b"],
    ["#0b0b0b", "#faf8f5"],
    ["#ffd2c4", "#0b0b0b"],
    ["#efe9df", "#0b0b0b"],
    ["#ffffff", "#0b0b0b"],
    ["#2a2a2a", "#faf8f5"],
];

// The big faint shape in the corner of each tile, used in turn: a circle, a half circle, a tilted square.
const SHAPES = [
    <circle key="circle" cx="50" cy="50" r="50" />,
    <path key="half" d="M0 100A50 50 0 0 1 100 100z" />,
    <rect key="square" x="18" y="18" width="64" height="64" transform="rotate(20 50 50)" />,
];

/**
 * "Browse categories", Chapter 2 (spec 5.5): a tile for each of the shop's categories with the
 * real number of books in it. A tile opens the shop on that category. Categories with no books
 * get no tile. categories come from GET /categories.
 */
export default function CategoryTiles() {
    const { data, error } = useFetch("/categories");
    const tiles = (data?.categories ?? []).filter(({ count }) => count > 0);
    if (error || (data && tiles.length === 0)) return null;

    return (
        <section id="categories" aria-label="Browse categories" className="pb-[92px] pt-5 lt700:py-[50px]">
            <div className="mx-auto max-w-wrap px-6">
                <SectionHeading
                    chapter="Chapter 2"
                    title={<>Browse <em className="wavy">categories</em></>}
                    sub="Pick one to see its books in the shop."
                    note={<MarginNote className="right-[5%] top-2">tap one to browse</MarginNote>}
                />
                <div className="grid grid-cols-3 gap-5 lt1000:grid-cols-2 lt700:grid-cols-1">
                    {!data
                        ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="min-h-[180px]" />)
                        : tiles.map(({ category, count }, i) => {
                            const [background, color] = COLOURS[i % COLOURS.length];
                            return (
                                <Link
                                    key={category}
                                    to={`/shop?${withShopParams(new URLSearchParams(), { category })}`}
                                    style={{ background, color }}
                                    className="relative flex min-h-[180px] flex-col justify-end overflow-hidden border-2.5 border-ink p-5 text-left transition-[transform,box-shadow] duration-[120ms] hover:-translate-x-1 hover:-translate-y-1 hover:-rotate-[.8deg] hover:shadow-hard-lg motion-reduce:transition-none"
                                >
                                    <svg viewBox="0 0 100 100" aria-hidden="true" className="pointer-events-none absolute -right-2.5 -top-2.5 h-auto w-[62%] fill-current opacity-[.16]">
                                        {SHAPES[i % SHAPES.length]}
                                    </svg>
                                    <strong className="relative font-display text-[clamp(26px,3.2vw,42px)] font-black uppercase leading-[.9] tracking-[-.02em]">{category}</strong>
                                    <span className="relative mt-2 font-mono text-[12.5px] font-bold leading-[normal]">
                                        {count} {count === 1 ? "title" : "titles"} ↗
                                    </span>
                                </Link>
                            );
                        })}
                </div>
            </div>
        </section>
    );
}