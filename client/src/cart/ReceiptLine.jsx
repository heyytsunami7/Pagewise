import BookCover from "@/components/book/BookCover";
import { MAX_QTY_PER_LINE } from "@/constants";
import { formatPrice } from "@/utils/formatPrice";

const STEP =
    "grid h-[22px] w-[22px] place-items-center border-[1.5px] border-k bg-transparent p-0 font-mono text-[13px] font-bold leading-none text-k enabled:hover:bg-k enabled:hover:text-[#fffdf6] disabled:opacity-35";

/**
 * One line on the receipt: a 38px cover, title, author, a joined − n + stepper and the line price.
 * item is a line from the cart (bookId, qty, book, availableQty, unavailable, lineTotalPaise).
 *   onSetQty(item, qty)   called with the new quantity; the − button at 1 calls onRemove instead
 *   onRemove(item)
 * A book that is gone, archived or sold out has no stepper: it says so and offers Remove.
 */
export default function ReceiptLine({ item, onSetQty, onRemove }) {
    const { book, qty, unavailable, availableQty, lineTotalPaise } = item;
    const title = book?.title ?? "A book that is no longer sold";
    const max = Math.min(MAX_QTY_PER_LINE, availableQty);

    return (
        <li className="grid grid-cols-[38px_1fr_auto] items-start gap-3 border-t border-k/10 py-3 first:border-t-0">
            <div className={unavailable ? "w-[38px] opacity-50 grayscale" : "w-[38px]"}>
                {book ? <BookCover book={book} decorative className="rounded-[2px] border-[1.5px] shadow-none" /> : <div className="aspect-[2/3] border-[1.5px] border-k bg-k/10" />}
            </div>
            <div className="flex min-w-0 flex-col gap-px">
                <b className={`font-mono text-[12.5px] font-bold leading-[1.3] ${unavailable ? "text-[#6b6660] line-through" : ""}`}>{title}</b>
                {book && <small className="text-[11px] text-[#6b6660]">{book.authors?.join(", ")}</small>}
                {unavailable ? (
                    <span className="mt-1.5 flex items-center gap-2 text-[11px] font-bold">
                        <span className="text-[#b3311a]">No longer available</span>
                        <button type="button" onClick={() => onRemove(item)} aria-label={`Remove ${title}`} className="border-b border-current font-bold uppercase hover:text-[#b3311a]">
                            Remove
                        </button>
                    </span>
                ) : (
                    <>
                        <span role="group" aria-label={`Quantity of ${title}`} className="mt-[7px] flex items-center">
                            <button
                                type="button"
                                aria-label={`Remove one ${title}`}
                                onClick={() => (qty <= 1 ? onRemove(item) : onSetQty(item, qty - 1))}
                                className={`${STEP} rounded-l-[4px]`}
                            >
                                &minus;
                            </button>
                            <i className="grid h-[22px] min-w-[26px] place-items-center border-y-[1.5px] border-k font-mono text-xs font-bold not-italic">{qty}</i>
                            <button
                                type="button"
                                aria-label={`Add one ${title}`}
                                disabled={qty >= max}
                                onClick={() => onSetQty(item, qty + 1)}
                                className={`${STEP} rounded-r-[4px]`}
                            >
                                +
                            </button>
                        </span>
                        {qty > availableQty && <span className="mt-1 text-[11px] font-bold text-[#b3311a]">Only {availableQty} left</span>}
                    </>
                )}
            </div>
            <span className="whitespace-nowrap font-bold">{unavailable ? "—" : formatPrice(lineTotalPaise)}</span>
        </li>
    );
}