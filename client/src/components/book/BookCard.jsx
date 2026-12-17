import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { flyToCart } from "@/cart/flyToCart";
import { useAddToCart } from "@/cart/useAddToCart";
import BookCover from "@/components/book/BookCover";
import PriceTag from "@/components/PriceTag";
import { Button } from "@/components/ui/button";
import { stockStatus } from "@/utils/stock";
import { cn } from "@/lib/utils";

// Every card in a row of three gets a different strip of washi tape.
const WASHI = ["", "washi-2", "washi-3"];
// The dog-ear fold is cut in the colour of the section behind the card.
const SURFACE = { page: "", tint: "cutbg-tint", dark: "cutbg-foot" };

/**
 * One book on the shelf: washi tape, the cover with its round price sticker, a wooden plank,
 * then title, author and an "Add to cart" button (or a disabled "Sold out").
 *   <BookCard book={book} index={i} />
 * The button adds one copy to the cart (see useAddToCart), then says "Added ✓" for a moment. Pass
 * onAdd(book) to do something else instead; it should resolve true when the book went in.
 * book is a book from the API (_id, title, authors, coverUrl, pricePaise, stock, description).
 *   index      the card's place in its grid or row; it only picks the tape pattern.
 *   rank       a number puts a bookmark ribbon on the card (best sellers).
 *   isNew      a "New" rubber stamp.
 *   staffPick  a "Staff pick" rubber stamp.
 *   surface    "page" (default), "tint" or "dark": the section behind the card, for the dog-ear.
 * A sold-out book gets a big "Sold out" stamp instead of the other stamps.
 * Hovering the cover, or tabbing into the card, flips the cover over to show the blurb.
 */
export default function BookCard({ book, index = 0, rank, isNew, staffPick, surface = "page", onAdd, className }) {
    const soldOut = stockStatus(book.stock).key === "out";
    const to = `/book/${book._id}`;
    const addToCart = useAddToCart();
    const [busy, setBusy] = useState(false);
    const [added, setAdded] = useState(false);
    const timer = useRef(0);
    const flip = useRef(null); // the turning card; its first child is the cover that flies to the cart
    useEffect(() => () => clearTimeout(timer.current), []);

    async function add() {
        setBusy(true);
        const ok = await (onAdd ? onAdd(book) : addToCart(book));
        setBusy(false);
        if (ok) {
            flyToCart(flip.current?.firstElementChild);
            setAdded(true);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => setAdded(false), 1100);
        }
    }

    return (
        <article className={cn("group/card relative flex flex-col gap-1", className)}>
            <span aria-hidden="true" className={cn("washi", WASHI[index % WASHI.length])} />
            {rank && (
                <span
                    role="img"
                    aria-label={`Rank ${rank}`}
                    className="absolute -top-1.5 right-3 z-[7] drop-shadow-[0_3px_2px_rgba(0,0,0,.35)]"
                >
                    <i className="block h-[62px] w-[34px] bg-acc pt-2 text-center font-display text-base font-black not-italic leading-none text-k [clip-path:polygon(0_0,100%_0,100%_100%,50%_82%,0_100%)]">
                        {rank}
                    </i>
                </span>
            )}
            {/* the cover is a second link to the book page; the title below is the one keyboards and screen readers use */}
            <Link
                to={to}
                tabIndex={-1}
                aria-hidden="true"
                className={cn("group/cv dogear relative z-[2] block [perspective:900px]", SURFACE[surface])}
            >
                {/* the flip: the cover and its back face sit on one card that turns over */}
                <div
                    ref={flip}
                    className={cn(
                        "relative transition-transform duration-[600ms] ease-[cubic-bezier(.2,.7,.2,1)] [transform-style:preserve-3d]",
                        "group-hover/cv:[transform:rotateY(180deg)] group-focus-within/card:[transform:rotateY(180deg)]",
                        "motion-reduce:transition-none",
                    )}
                >
                    <BookCover book={book} soldOut={soldOut} decorative className="[backface-visibility:hidden]" />
                    <div className="absolute inset-0 flex flex-col gap-[7px] border-2.5 border-ink bg-card p-3.5 text-ink shadow-hard [backface-visibility:hidden] [transform:rotateY(180deg)]">
                        <b className="line-clamp-2 font-display text-[15px] font-black leading-[1.1]">{book.title}</b>
                        {book.rating > 0 && <span className="font-mono text-sm font-bold text-hot">★ {book.rating.toFixed(1)}</span>}
                        <p className="line-clamp-6 font-serif text-base italic leading-[1.3]">{book.description}</p>
                        <small className="mt-auto truncate font-mono text-xs text-mute">{book.authors?.join(", ")}</small>
                    </div>
                </div>
                {soldOut ? (
                    <span className="rstamp rstamp-sold">Sold out</span>
                ) : (
                    <>
                        {isNew && <span className="rstamp rstamp-new">New</span>}
                        {staffPick && <span className="rstamp rstamp-staff">Staff pick</span>}
                    </>
                )}
                <PriceTag paise={book.pricePaise} variant="sticker" />
            </Link>
            <span aria-hidden="true" className="plank" />
            <h3 className="font-display text-[17px] font-extrabold uppercase leading-[1.08]">
                <Link to={to}>{book.title}</Link>
            </h3>
            <p className="mb-1 mt-0.5 font-mono text-[12.5px] leading-[normal] text-mute">{book.authors?.join(", ")}</p>
            {/* the sticker above shows the price to sighted shoppers; this is the one screen readers get */}
            <PriceTag paise={book.pricePaise} className="sr-only" />
            <Button
                variant="small"
                disabled={soldOut || busy}
                onClick={add}
                aria-live="polite"
                className={cn("mt-2.5 self-start", added && "pop")}
            >
                {soldOut ? "Sold out" : added ? "Added ✓" : "Add to cart"}
            </Button>
        </article>
    );
}