import { useState } from "react";
import { Button } from "@/components/ui/button";
import { MAX_QTY_PER_LINE } from "@/constants";
import { cn } from "@/lib/utils";
import { cartQty, useCartStore } from "@/store/cartStore";
import { useAddToCart } from "./useAddToCart";

const STEP =
    "grid h-11 w-11 place-items-center border-2.5 border-ink bg-card font-display text-xl font-black leading-none text-ink transition-colors enabled:hover:bg-acc enabled:hover:text-k disabled:opacity-40";

/**
 * The quantity stepper and "Add to cart" button for one book (the book page).
 *   <AddToCart book={book} />
 * The stepper runs from 1 to the most that can be bought (10, or the stock if lower). A visitor who
 * is not logged in is sent to the login page and brought back here (see useAddToCart). Sold-out
 * books get a disabled button. It also says how many copies are already in the cart.
 */
export default function AddToCart({ book }) {
    const addBook = useAddToCart();
    const inCart = useCartStore((state) => cartQty(state.items, book._id));
    const [qty, setQty] = useState(1);
    const [busy, setBusy] = useState(false);

    const max = Math.min(MAX_QTY_PER_LINE, Math.max(book.stock, 0));
    if (max === 0) {
        return (
            <Button disabled className="mt-8">
                Sold out
            </Button>
        );
    }

    async function add() {
        setBusy(true);
        const added = await addBook(book, qty);
        setBusy(false);
        if (added) setQty(1);
    }

    return (
        <div className="mt-8">
            <div className="flex flex-wrap items-center gap-4">
                <div role="group" aria-label="Quantity" className="flex items-center shadow-hard-sm">
                    <button type="button" aria-label="Fewer copies" disabled={qty <= 1} onClick={() => setQty(qty - 1)} className={STEP}>
                        &minus;
                    </button>
                    <output aria-live="polite" aria-label="Copies" className={cn(STEP, "w-14 border-x-0 font-mono text-lg")}>
                        {qty}
                    </output>
                    <button type="button" aria-label="More copies" disabled={qty >= max} onClick={() => setQty(qty + 1)} className={STEP}>
                        +
                    </button>
                </div>
                <Button onClick={add} disabled={busy}>
                    {busy ? "Adding…" : "Add to cart"}
                </Button>
            </div>
            {inCart > 0 && <p className="mt-3 font-mono text-[12.5px] leading-[normal] text-mute">{inCart} in your cart</p>}
        </div>
    );
}