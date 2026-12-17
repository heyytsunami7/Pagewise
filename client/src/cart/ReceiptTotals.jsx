import { FREE_SHIPPING_THRESHOLD_PAISE } from "@/constants";
import { formatPrice } from "@/utils/formatPrice";

/**
 * The bottom of the receipt: subtotal, shipping, total, and either "Free shipping applied ✓" or a
 * progress bar to free shipping with "Add ₹X more for free shipping" (spec 5.17).
 *   <ReceiptTotals totals={totals} />
 * totals is what the cart API sends (it works the money out; nothing is added up here). With
 * nothing buyable in the cart there is no shipping to talk about, so only the amounts show.
 */
export default function ReceiptTotals({ totals }) {
    const { itemCount, subtotalPaise, shippingPaise, totalPaise, freeShippingRemainingPaise } = totals;
    const percent = Math.min(100, Math.round((subtotalPaise / FREE_SHIPPING_THRESHOLD_PAISE) * 100));

    return (
        <div>
            <dl className="grid gap-[5px] text-[#4a4540]">
                <div className="flex justify-between">
                    <dt>Subtotal</dt>
                    <dd>{formatPrice(subtotalPaise)}</dd>
                </div>
                <div className="flex justify-between">
                    <dt>Shipping</dt>
                    <dd>{shippingPaise ? formatPrice(shippingPaise) : "Free"}</dd>
                </div>
                <div className="mt-2.5 flex justify-between border-t-[1.5px] border-k pt-2.5 font-mono text-[17px] font-extrabold text-k">
                    <dt>Total</dt>
                    <dd>{formatPrice(totalPaise)}</dd>
                </div>
            </dl>
            {itemCount > 0 &&
                (freeShippingRemainingPaise === 0 ? (
                    <p className="mt-1.5 text-center font-bold">Free shipping applied ✓</p>
                ) : (
                    <>
                        <div
                            role="img"
                            aria-label={`${percent}% of the way to free shipping`}
                            className="mb-1 mt-3.5 h-[7px] overflow-hidden rounded-full border-[1.5px] border-k"
                        >
                            <i className="block h-full bg-[#ff5a36]" style={{ width: `${percent}%` }} />
                        </div>
                        <p className="mt-1.5 text-center text-[#6b6660]">Add {formatPrice(freeShippingRemainingPaise)} more for free shipping</p>
                    </>
                ))}
        </div>
    );
}