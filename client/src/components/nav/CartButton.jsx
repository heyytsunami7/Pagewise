import { roundButton } from "@/components/nav/roundButton";
import { cn } from "@/lib/utils";

/**
 * The round bag button in the navbar, with an orange count badge when the cart is not empty.
 *   <CartButton count={3} onClick={openCart} />
 * On hover it tilts, grows a little and the bag wiggles (the `wig` class, see paper.css).
 */
export default function CartButton({ count = 0, onClick, className }) {
    return (
        <button
            type="button"
            data-cart-button=""
            onClick={onClick}
            aria-label={count > 0 ? `Open cart, ${count} ${count === 1 ? "item" : "items"}` : "Open cart"}
            className={cn(
                roundButton,
                "wig [transition:background-color_.15s,color_.15s,transform_.2s_cubic-bezier(.3,1.6,.5,1)] hover:-rotate-[8deg] hover:scale-[1.08]",
                className,
            )}
        >
            <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="h-[22px] w-[22px]"
            >
                <path d="M6 8h12l1 12H5L6 8z" />
                <path d="M9 8V6a3 3 0 0 1 6 0v2" />
            </svg>
            {count > 0 && (
                <b
                    aria-hidden="true"
                    className="absolute -right-2 -top-2 grid h-[22px] min-w-[22px] place-items-center rounded-pill border-2 border-ink bg-acc px-[5px] font-mono text-[11px] font-bold leading-none text-k"
                >
                    {count > 99 ? "99+" : count}
                </b>
            )}
        </button>
    );
}