import { Link } from "react-router-dom";
import BookCover from "@/components/book/BookCover";
import PriceTag from "@/components/PriceTag";
import { useFetch } from "@/hooks/useFetch";
import { formatPrice } from "@/utils/formatPrice";
import { cn } from "@/lib/utils";

// How far each cover tips and sinks, by its distance from the middle one (spec 5.2): the middle
// cover stands up straight, the next ones tip 11 degrees, the outer ones 22.
const DROP = [0, 24, 70];
const LIFT = [5, 2, 1]; // stacking order: the middle cover is on top
const WASHI = ["", "washi-2", "washi-3"];

/**
 * A hand of fanned book covers under the hero search (spec 5.2): the shop's featured books.
 * Hovering or tabbing to a cover lifts it and shows a black tag with its title and price; a click
 * opens the book. The middle cover wears a "Staff pick" stamp and its price sticker.
 * It shows nothing while the books load or if there are none.
 */
export default function HeroFan() {
    const { data } = useFetch("/books/featured", { limit: 5 });
    const books = data?.books ?? [];
    if (books.length === 0) return null;

    const middle = (books.length - 1) / 2;
    return (
        <div className="relative z-[3] mt-3.5 h-[360px] lt700:h-[300px]">
            {books.map((book, i) => {
                const offset = i - middle;
                const steps = Math.min(2, Math.round(Math.abs(offset)));
                const isMiddle = Math.round(offset) === 0 && Math.abs(offset) < 0.5;
                const price = formatPrice(book.pricePaise);
                return (
                    <Link
                        key={book._id}
                        to={`/book/${book._id}`}
                        aria-label={`${book.title}, ${price}`}
                        style={{ "--r": `${offset * 11}deg`, "--y": `${DROP[steps]}px`, zIndex: LIFT[steps] }}
                        className={cn(
                            "group absolute bottom-[18px] left-1/2 -ml-[100px] block w-[200px] origin-[50%_160%] outline-offset-8 lt700:-ml-[68px] lt700:bottom-0 lt700:w-[136px]",
                            "transition-transform duration-[350ms] ease-[cubic-bezier(.3,1.4,.5,1)] motion-reduce:transition-none",
                            "[transform:translateY(var(--y))_rotate(var(--r))]",
                            "hover:!z-[9] hover:[transform:translateY(calc(var(--y)-40px))_rotate(var(--r))]",
                            "focus-visible:!z-[9] focus-visible:[transform:translateY(calc(var(--y)-40px))_rotate(var(--r))]",
                        )}
                    >
                        <span aria-hidden="true" className={cn("washi", WASHI[i % 3 === 2 ? 2 : i % 2 === 1 ? 1 : 0])} />
                        <BookCover book={book} decorative />
                        {isMiddle && (
                            <>
                                <span aria-hidden="true" className="rstamp rstamp-staff !bottom-auto left-3 top-[34%]">
                                    Staff pick
                                </span>
                                <PriceTag paise={book.pricePaise} variant="sticker" className="pst-fan" />
                            </>
                        )}
                        <span
                            aria-hidden="true"
                            className="pointer-events-none absolute -top-[34px] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-pill bg-k px-3 py-1 font-display text-[13px] font-bold leading-[normal] text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
                        >
                            {book.title} · {price} · View →
                        </span>
                    </Link>
                );
            })}
        </div>
    );
}