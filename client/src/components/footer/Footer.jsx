import { Link } from "react-router-dom";
import stackedLogo from "@/assets/logo/pagewise-logo-stacked-cream.png";
import Contours from "@/components/Contours";
import Halftone from "@/components/Halftone";
import TornEdge from "@/components/TornEdge";
import NewsletterTicket from "@/components/footer/NewsletterTicket";
import { FOOTER_CONTOURS } from "@/utils/contours";

const SHOP = [
    { label: "Trending", to: "/#trending" },
    { label: "New arrivals", to: "/#new" },
    { label: "Best sellers", to: "/#best" },
];
// shortcut: there are no Shipping, Returns or Contact pages yet, so these go to the home page. Point them at real pages when they exist.
const HELP = [
    { label: "Shipping", to: "/" },
    { label: "Returns", to: "/" },
    { label: "Contact us", to: "/" },
];

const HEADING = "mb-3 font-mono text-[13px] font-bold uppercase leading-[normal] tracking-[.08em] text-acc";
const LINK = "block py-[3px] transition-colors hover:text-acc";

/**
 * The Pagewise footer, "Epilogue" (spec 5.15): a dark page of contour lines and drifting orange
 * dots under a torn top edge, with four columns and a bottom row.
 *   <Footer onSubscribe={(email) => ...} />
 * onSubscribe is handed on to the "Book news" email ticket.
 */
export default function Footer({ onSubscribe }) {
    return (
        <footer className="relative mt-10 overflow-hidden bg-foot pb-[84px] pt-[130px] text-c">
            <Contours preset={FOOTER_CONTOURS} tone="cream" className="z-[1]" />
            <Halftone variant="footer" />
            <TornEdge side="top" layers={["acc", "butter", "paper"]} seed={91} />
            <div className="relative z-[2] mx-auto max-w-[1200px] px-6">
                <div className="grid grid-cols-[1.5fr_1fr_1fr_1.5fr] gap-[34px] lt1000:grid-cols-2 lt700:grid-cols-1">
                    <div className="relative">
                        <span className="mb-3.5 block font-serif text-[22px] font-semibold italic leading-[normal] tracking-[.02em] text-pri before:mr-2.5 before:inline-block before:h-0.5 before:w-7 before:bg-current before:align-middle before:content-['']">
                            Epilogue
                        </span>
                        <Link to="/" aria-label="Pagewise home" className="relative inline-block">
                            <span aria-hidden="true" className="washi-logo" />
                            <img src={stackedLogo} alt="" className="block h-32 w-auto" />
                        </Link>
                        <p className="mt-2.5 max-w-[34ch] text-[#b9b3ab]">
                            An independent online bookshop. Good books, honest prices.
                        </p>
                    </div>
                    <div>
                        <h4 className={HEADING}>Shop</h4>
                        {SHOP.map(({ label, to }) => (
                            <Link key={label} to={to} className={LINK}>
                                {label}
                            </Link>
                        ))}
                    </div>
                    <div>
                        <h4 className={HEADING}>Help</h4>
                        {HELP.map(({ label, to }) => (
                            <Link key={label} to={to} className={LINK}>
                                {label}
                            </Link>
                        ))}
                    </div>
                    <div>
                        <h4 className={HEADING}>Book news</h4>
                        <NewsletterTicket onSubscribe={onSubscribe} />
                    </div>
                </div>
                <div className="mt-11 flex flex-wrap justify-between gap-2 border-t border-[#2a2a2a] pt-[18px] font-mono text-[12.5px] leading-[normal] text-[#8f8a83]">
                    <span>&copy; {new Date().getFullYear()} Pagewise.</span>
                    <span className="font-serif text-[21px] font-semibold italic leading-[normal] text-[#d9d3cb]">— the end —</span>
                    <span>React · Express · MongoDB · Node</span>
                </div>
            </div>
        </footer>
    );
}   