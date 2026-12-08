import { stockStatus } from "@/utils/stock";
import { cn } from "@/lib/utils";

// A small pill under a title or next to the price: "In stock", "Only 3 left" or "Sold out".
const TONE = {
    in: "border-ink text-ink",
    low: "border-hot text-hot", // --hot is the orange that stays readable at small sizes
    out: "border-ink bg-ink text-paper",
};

export default function StockBadge({ stock, className }) {
    const { key, label } = stockStatus(stock);
    return (
        <span
            className={cn(
                "inline-block rounded-pill border-2 px-3 py-0.5 font-mono text-[12.5px] font-semibold uppercase leading-[normal] tracking-[.06em]",
                TONE[key],
                className,
            )}
        >
            {label}
        </span>
    );
}