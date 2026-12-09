import { useState } from "react";
import { placeholderCover } from "@/utils/placeholderCover";
import { cn } from "@/lib/utils";

/**
 * A book's cover, 2:3, with the Pagewise ink border and hard shadow.
 * Shows book.coverUrl; if the book has none, or the picture fails to load, it draws a generated
 * cover instead (spec 7.6): two inks, one of four shapes, a halftone overlay, title and author.
 *   <BookCover book={book} />
 * book needs _id, title, authors and (optionally) coverUrl.
 *   soldOut     greys the cover out.
 *   decorative  for a cover inside a card that already says the title in text: the picture gets
 *               no alt text, so a screen reader does not hear the title twice.
 */
export default function BookCover({ book, soldOut = false, decorative = false, className }) {
    // remember which url failed, so a book that gets a new coverUrl tries the picture again
    const [failedUrl, setFailedUrl] = useState(null);
    const frame = cn(
        "relative block aspect-[2/3] w-full overflow-hidden border-2.5 border-ink shadow-hard",
        soldOut && "grayscale-[.85] brightness-[.92]",
        className,
    );

    if (book.coverUrl && book.coverUrl !== failedUrl) {
        return (
            <img
                src={book.coverUrl}
                alt={decorative ? "" : book.title}
                loading="lazy"
                onError={() => setFailedUrl(book.coverUrl)}
                className={cn(frame, "h-auto bg-butter object-cover object-top")}
            />
        );
    }

    const { paper, text, shapes } = placeholderCover(book._id);
    return (
        <div
            aria-hidden={decorative ? "true" : undefined}
            style={{ background: paper, color: text }}
            // the halftone: 1px dark dots on a 7px grid, printed over everything
            className={cn(
                frame,
                "after:pointer-events-none after:absolute after:inset-0 after:mix-blend-multiply after:content-['']",
                "after:bg-[radial-gradient(circle,rgba(0,0,0,.2)_1px,transparent_1.7px)] after:bg-[length:7px_7px]",
            )}
        >
            <svg viewBox="0 0 200 300" aria-hidden="true" className="absolute inset-0 h-full w-full">
                {shapes.map(({ tag: Shape, attrs, multiply }, i) => (
                    <Shape key={i} {...attrs} style={multiply ? { mixBlendMode: "multiply" } : undefined} />
                ))}
            </svg>
            <span className="absolute bottom-[30px] left-3 right-2 z-[2] line-clamp-5 font-display text-[22px] font-black uppercase leading-[.92] [overflow-wrap:anywhere]">
                {book.title}
            </span>
            <span className="absolute bottom-2.5 left-3 right-2 z-[2] truncate font-mono text-[10.5px] font-bold">
                {book.authors?.join(", ")}
            </span>
        </div>
    );
}