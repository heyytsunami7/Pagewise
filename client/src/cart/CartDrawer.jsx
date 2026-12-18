import { useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { Button, buttonVariants } from "@/components/ui/button";
import Barcode from "@/components/Barcode";
import { useCartDrawer } from "@/store/cartDrawerStore";
import { useCartStore } from "@/store/cartStore";
import { cn } from "@/lib/utils";
import { cartCode } from "@/utils/barcode";
import { tornClip, ZIGZAG_CLIP } from "@/utils/tornClip";
import ReceiptLine from "./ReceiptLine";
import ReceiptTotals from "./ReceiptTotals";

// The drawer's torn left edge: the same ragged line every time (spec 5.17: seed 23, amp 9, 44 steps).
const TORN_LEFT = tornClip({ side: "left", seed: 23, amp: 9, n: 44 });

const NOW_FORMAT = { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" };

/**
 * The cart, as a receipt, in a drawer that slides in from the right (spec 5.17). It is a native
 * <dialog>: it traps the focus, closes on Escape and gives the focus back to the cart button.
 * Mount it once in the app's frame; useCartDrawer().show() opens it.
 * Each line has a − n + stepper (− at 1 removes the book); a book that is no longer sold can be
 * removed. If a change is refused (for example the stock dropped), the cart is reloaded so the
 * lines show the truth. The receipt ends with a barcode made from the cart and a thank you.
 */
export default function CartDrawer() {
    const dialog = useRef(null);
    const open = useCartDrawer((state) => state.open);
    const hide = useCartDrawer((state) => state.hide);
    const items = useCartStore((state) => state.items);
    const totals = useCartStore((state) => state.totals);
    useEffect(() => {
        const element = dialog.current;
        if (open && !element.open) {
            if (element.showModal) element.showModal();
            else element.setAttribute("open", ""); // very old browsers: shown, but not modal
        } else if (!open && element.open) {
            if (element.close) element.close();
            else element.removeAttribute("open");
        }
    }, [open]);

    // the time on the receipt is when the drawer was opened
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const printedAt = useMemo(() => new Date().toLocaleString("en-IN", NOW_FORMAT), [open]);

    async function change(call) {
        try {
            await call();
        } catch (error) {
            toast.error(error.message || "Could not change your cart");
            useCartStore.getState().load();
        }
    }
    const setQty = (item, qty) => change(() => useCartStore.getState().setQty(item.bookId, qty));
    const remove = (item) => change(() => useCartStore.getState().remove(item.bookId));

    return (
        <dialog
            ref={dialog}
            aria-labelledby="cart-title"
            onClose={hide}
            // a click on the dark backdrop lands on the dialog element itself
            onClick={(event) => event.target === event.currentTarget && hide()}
            style={{ clipPath: TORN_LEFT }}
            className="m-0 ml-auto h-full max-h-none w-full max-w-[410px] border-0 bg-paper p-0 text-ink shadow-none backdrop:bg-black/60"
        >
            {open && (
                <div className="binder relative h-full overflow-y-auto py-6 pl-[42px] pr-6">
                    <div className="flex items-center justify-between gap-4">
                        <h2 id="cart-title" className="font-display text-[40px] font-black leading-none">
                            Your cart
                        </h2>
                        <button type="button" onClick={hide} className="border-b-2 border-current font-mono text-[13px] font-bold uppercase leading-[normal] tracking-[.05em] hover:text-hot">
                            Close
                        </button>
                    </div>

                    {items.length === 0 ? (
                        <div className="mt-5">
                            <p className="text-mute">Your cart is empty. Add a book to get started.</p>
                            <Link to="/shop" onClick={hide} className="mt-4 inline-block border-b-2 border-current font-display font-bold hover:text-hot">
                                Browse the shop
                            </Link>
                        </div>
                    ) : (
                        <div className="mt-[18px] [filter:drop-shadow(0_6px_8px_rgba(0,0,0,.28))]">
                            <section aria-label="Receipt" style={{ clipPath: ZIGZAG_CLIP }} className="bg-[#fffdf6] px-5 pb-[34px] pt-[22px] font-mono text-[12.5px] leading-[1.4] text-k">
                                <header className="grid gap-[3px] text-center">
                                    <b className="font-mono text-sm font-bold tracking-[.2em]">PAGEWISE</b>
                                    <span className="text-[11px] text-[#6b6660]">{printedAt}</span>
                                </header>
                                <ul className="mb-3 mt-4 border-y-[1.5px] border-dashed border-k/35">
                                    {items.map((item) => (
                                        <ReceiptLine key={item.bookId} item={item} onSetQty={setQty} onRemove={remove} />
                                    ))}
                                </ul>
                                <ReceiptTotals totals={totals} />
                                <div className="mt-[18px]">
                                    <Barcode code={cartCode(items)} className="h-[34px]" />
                                </div>
                                <p className="mt-2 text-center">Thank you for reading.</p>
                            </section>
                        </div>
                    )}
                    {items.length > 0 &&
                        (totals.itemCount > 0 ? (
                            <Link to="/checkout" onClick={hide} className={cn(buttonVariants(), "mt-[22px] w-full justify-center")}>
                                Place order
                            </Link>
                        ) : (
                            // nothing in the cart can be bought (every book is gone): remove them first
                            <Button disabled className="mt-[22px] w-full justify-center">
                                Place order
                            </Button>
                        ))}
                </div>
            )}
        </dialog>
    );
}