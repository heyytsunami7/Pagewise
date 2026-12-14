import { useNavigate } from "react-router-dom";
import Contours from "@/components/Contours";
import Halftone from "@/components/Halftone";
import MarginNote from "@/components/MarginNote";
import TornEdge from "@/components/TornEdge";
import HeroFan from "@/home/HeroFan";
import HeroSearch from "@/home/HeroSearch";
import PopularChips from "@/home/PopularChips";
import { useFetch } from "@/hooks/useFetch";
import { HERO_CONTOURS } from "@/utils/contours";
import { shopSearchPath } from "@/utils/shopQuery";

/**
 * The top of the home page, "Prologue" (spec 5.2): a tinted page of contour lines and drifting
 * dots with a welcome, the search bar, the shop's real book count in the kicker (stats is the
 * answer of GET /stats, or nothing yet), its biggest categories as chips and a fan of featured
 * covers, with a torn bottom edge laid over the covers' feet.
 */
export default function Hero({ stats }) {
    const navigate = useNavigate();
    const { data: categories } = useFetch("/categories");

    return (
        <section className="relative isolate overflow-hidden bg-tint pb-2 pt-16 text-center lt700:pt-11">
            <Contours preset={HERO_CONTOURS} className="-z-10" />
            <Halftone variant="hero" />
            <div className="relative mx-auto max-w-wrap px-6">
                <span className="mb-2.5 block font-serif text-[22px] font-semibold italic leading-[normal] tracking-[.02em] text-hot before:mr-2.5 before:inline-block before:h-0.5 before:w-7 before:bg-current before:align-middle before:content-['']">
                    Prologue
                </span>
                <p className="mb-5 inline-block rounded-pill border-2 border-ink px-4 py-1 font-mono text-[12.5px] uppercase leading-[normal] tracking-[.08em]">
                    Independent bookshop
                    {stats && <span className="lt700:hidden"> · {stats.books} books on the shelf</span>}
                </p>
                <h1 className="mx-auto mb-8 max-w-[14ch] font-display text-[clamp(46px,6.6vw,96px)] font-black leading-[.95] tracking-[-.04em]">
                    What will you <em className="wavy-hero">read next?</em>
                </h1>
                <div className="relative">
                    <HeroSearch onSearch={(q) => navigate(shopSearchPath(q))} onPick={(book) => navigate(`/book/${book._id}`)} />
                    <MarginNote arrow="left" className="-bottom-[18px] right-[4%] lt1000:hidden">
                        psst: try &quot;cosy mystery&quot;
                    </MarginNote>
                </div>
                <PopularChips categories={categories?.categories} />
                <HeroFan />
            </div>
            <TornEdge side="bottom" layers={["peach", "apricot", "paper"]} seed={5} />
        </section>
    );
}