import { useRef } from "react";
import { Link } from "react-router-dom";
import BookCover from "@/components/book/BookCover";
import MarginNote from "@/components/MarginNote";
import PriceTag from "@/components/PriceTag";
import SectionHeading from "@/components/SectionHeading";
import TornEdge from "@/components/TornEdge";
import Skeleton from "@/components/ui/skeleton";
import { useFetch } from "@/hooks/useFetch";
import { cn } from "@/lib/utils";

const ARROW =
    "grid h-[46px] w-[46px] place-items-center rounded-full border-2.5 border-c bg-transparent pb-1 font-display text-[28px] font-extrabold leading-none text-c transition-[background-color,color,transform] duration-200 hover:bg-acc hover:text-k motion-reduce:transition-none";

/**
 * "Trending now", Chapter 1 (spec 5.4): a dark section with torn edges and a row of books you
 * scroll sideways. Each book has a giant outlined rank number behind its cover. The books are
 * the shop's hand-picked ones (GET /books/featured), ten at most. The section is left out if
 * there are none or the shop cannot be reached.
 */
export default function TrendingRow() {
    const { data, error } = useFetch("/books/featured", { limit: 10 });
    const row = useRef(null);
    const books = data?.books ?? [];
    if (error || (data && books.length === 0)) return null;

    // the arrows scroll the row 80% of its width; people who ask for less motion jump instead
    const scroll = (direction) =>
        row.current?.scrollBy({
            left: direction * row.current.clientWidth * 0.8,
            behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        });

    return (
        <section id="trending" aria-label="Trending now" className="relative bg-foot py-[84px] pb-[92px] text-c lt700:py-[50px]">
            <TornEdge side="top" layers={["butter", "paper"]} seed={41} />
            <TornEdge side="bottom" layers={["peach", "paper"]} seed={53} />
            <div className="relative z-[5] mx-auto max-w-wrap px-6">
                <SectionHeading
                    tone="dark"
                    chapter="Chapter 1"
                    title={<>Trending <em className="wavy">now</em></>}
                    sub={<>The <span className="circled">top 10</span> on the shelf right now</>}
                    note={<MarginNote className="right-[130px] top-1.5 text-acc">swipe!</MarginNote>}
                >
                    <div className="flex gap-3">
                        <button type="button" aria-label="Scroll trending left" onClick={() => scroll(-1)} className={cn(ARROW, "hover:-translate-x-1")}>
                            &#8249;
                        </button>
                        <button type="button" aria-label="Scroll trending right" onClick={() => scroll(1)} className={cn(ARROW, "hover:translate-x-1")}>
                            &#8250;
                        </button>
                    </div>
                </SectionHeading>

                <ul
                    ref={row}
                    tabIndex={0}
                    aria-label="Top 10 trending books, scrolls sideways"
                    className="flex snap-x snap-mandatory overflow-x-auto px-2 pb-8 pt-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                    {!data
                        ? Array.from({ length: 5 }, (_, i) => (
                            <li key={i} className="flex-none pr-[22px]">
                                <Skeleton className="mt-[60px] h-[255px] w-[170px] bg-c/15" />
                            </li>
                        ))
                        : books.map((book, i) => (
                            <li
                                key={book._id}
                                style={{ "--nsz": "clamp(150px,15vw,210px)" }}
                                className="flex flex-none snap-start items-start pr-[22px]"
                            >
                                <span
                                    aria-hidden="true"
                                    className="relative z-0 -mr-[.34em] mt-[calc(255px-var(--nsz)*.74)] select-none font-display text-[length:var(--nsz)] font-black leading-[.74] tracking-[-.07em] text-transparent [-webkit-text-stroke:3px_rgb(var(--c))]"
                                >
                                    {i + 1}
                                </span>
                                <div className="relative z-[1] w-[170px] transition-transform duration-200 hover:-translate-y-1.5 hover:scale-[1.06] motion-reduce:transition-none">
                                    <span aria-hidden="true" className={cn("washi", i % 2 === 1 ? "rotate-[5deg]" : "washi-3")} />
                                    <Link to={`/book/${book._id}`} tabIndex={-1} aria-hidden="true" className="relative block">
                                        <BookCover book={book} decorative className="border-c shadow-[0_14px_26px_rgba(0,0,0,.5)]" />
                                        <PriceTag paise={book.pricePaise} variant="sticker" />
                                    </Link>
                                    <h3 className="mt-7 font-display text-[15px] font-extrabold leading-[1.12]">
                                        <Link to={`/book/${book._id}`}>{book.title}</Link>
                                    </h3>
                                    <p className="mt-[3px] font-mono text-xs leading-[normal] text-[#b9b3ab]">{book.authors?.join(", ")}</p>
                                    <PriceTag paise={book.pricePaise} className="sr-only" />
                                </div>
                            </li>
                        ))}
                </ul>
            </div>
        </section>
    );
}