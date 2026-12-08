import { formatPrice } from "@/utils/formatPrice";
import { cn } from "@/lib/utils";

/**
 * A price from paise: <PriceTag paise={44900} /> shows "₹449".
 *   text (default)  bold price for a card or the book page.
 *   sticker         the round orange sticker stuck on a cover (put it inside a `relative` cover wrapper).
 *                   It repeats the price shown in the card text, so screen readers skip it.
 */
export default function PriceTag({ paise, variant = "text", className }) {
    const price = formatPrice(paise);
    if (variant === "sticker") {
        return (
            <span aria-hidden="true" className={cn("pst", className)}>
                {price}
            </span>
        );
    }
    return <span className={cn("font-display text-lg font-extrabold", className)}>{price}</span>;
}