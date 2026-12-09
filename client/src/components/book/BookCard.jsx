import { Link } from "react-router-dom";
import BookCover from "@/components/book/BookCover";
import PriceTag from "@/components/PriceTag";
import { Button } from "@/components/ui/button";
import { stockStatus } from "@/utils/stock";
import { cn } from "@/lib/utils";

// Every card in a row of three gets a different strip of washi tape.
const WASHI = ["", "washi-2", "washi-3"];

/**
 * One book on the shelf: washi tape, the cover with its round price sticker, a wooden plank,
 * then title, author and an "Add to cart" button (or a disabled "Sold out").
 *   <BookCard book={book} index={i} onAdd={(book) => addToCart(book)} />
 * book is a book from the API (_id, title, authors, coverUrl, pricePaise, stock).
 * index is the card's place in its grid or row; it only picks the tape pattern.
 */
export default function BookCard({ book, index = 0, onAdd, className }) {
    const soldOut = stockStatus(book.stock).key === "out";
    const to = `/book/${book._id}`;

    return (
        <article className={cn("relative flex flex-col gap-1", className)}>
            <span aria-hidden="true" className={cn("washi", WASHI[index % WASHI.length])} />
            {/* the cover is a second link to the book page; the title below is the one keyboards and screen readers use */}
            <Link to={to} tabIndex={-1} aria-hidden="true" className="relative z-[2] block">
                <BookCover book={book} soldOut={soldOut} decorative />
                <PriceTag paise={book.pricePaise} variant="sticker" />
            </Link>
            <span aria-hidden="true" className="plank" />
            <h3 className="font-display text-[17px] font-extrabold uppercase leading-[1.08]">
                <Link to={to}>{book.title}</Link>
            </h3>
            <p className="mb-1 mt-0.5 font-mono text-[12.5px] leading-[normal] text-mute">{book.authors?.join(", ")}</p>
            {/* the sticker above shows the price to sighted shoppers; this is the one screen readers get */}
            <PriceTag paise={book.pricePaise} className="sr-only" />
            <Button variant="small" disabled={soldOut} onClick={() => onAdd?.(book)} className="mt-2.5 self-start">
                {soldOut ? "Sold out" : "Add to cart"}
            </Button>
        </article>
    );
}