import { FREE_SHIPPING_THRESHOLD_PAISE } from "@/constants";
import { formatPrice } from "@/utils/formatPrice";

const icon = (paths) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-[26px] w-[26px]">
        {paths}
    </svg>
);

/**
 * The four promises under the hero (spec 5.3), in a 2 x 2 grid with ink dividers.
 *   <TrustStrip stats={stats} />
 * stats is the answer of GET /stats (or nothing yet): the last promise quotes the real number of
 * books that can be read free online.
 */
export default function TrustStrip({ stats }) {
    const items = [
        {
            title: "Free shipping",
            sub: `On orders over ${formatPrice(FREE_SHIPPING_THRESHOLD_PAISE)}`,
            tone: "bg-peach",
            glyph: icon(
                <>
                    <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z" />
                    <circle cx="7" cy="18" r="2" />
                    <circle cx="17" cy="18" r="2" />
                </>,
            ),
        },
        {
            title: "Easy returns",
            sub: "7-day return window",
            tone: "bg-acc",
            glyph: icon(<path d="M4 12a8 8 0 0 1 14-5M20 12a8 8 0 0 1-14 5M18 3v4h-4M6 21v-4h4" />),
        },
        {
            title: "Secure payments",
            sub: "UPI and cards, through Razorpay",
            tone: "bg-apricot",
            glyph: icon(
                <>
                    <rect x="5" y="11" width="14" height="9" rx="2" />
                    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                </>,
            ),
        },
        {
            title: "Free to read",
            sub: stats ? `${stats.freeToRead} books you can read online` : "Books you can read online",
            tone: "bg-butter",
            glyph: icon(
                <>
                    <path d="M4 5a2 2 0 0 1 2-2h13v17H6a2 2 0 0 0-2 2z" />
                    <path d="M8 7h7" />
                </>,
            ),
        },
    ];

    return (
        <section aria-label="Why shop here" className="mx-auto max-w-wrap px-6 py-12">
            <ul className="grid grid-cols-2 border-y-2.5 border-ink">
                {items.map(({ title, sub, tone, glyph }) => (
                    <li
                        key={title}
                        className="flex items-center gap-4 border-ink px-5 py-6 odd:border-r-2.5 [&:nth-child(-n+2)]:border-b-2.5 lt560:flex-col lt560:items-start lt560:gap-3 lt560:px-3"
                    >
                        <span className={`grid h-[58px] w-[58px] flex-none place-items-center rounded-full border-2.5 border-ink text-k ${tone}`}>{glyph}</span>
                        <div>
                            <h3 className="font-display text-[19px] font-extrabold leading-[normal]">{title}</h3>
                            <p className="text-[15px] leading-[normal] text-mute">{sub}</p>
                        </div>
                    </li>
                ))}
            </ul>
        </section>
    );
}