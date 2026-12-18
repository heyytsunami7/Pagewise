import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Spinner from "@/components/ui/spinner";
import EmptyState from "@/components/ui/empty-state";
import { Button, buttonVariants } from "@/components/ui/button";
import ReceiptTotals from "@/cart/ReceiptTotals";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useCartDrawer } from "@/store/cartDrawerStore";
import { useCartStore } from "@/store/cartStore";
import { formatPrice } from "@/utils/formatPrice";
import AddressForm from "./AddressForm";
import { payForCart } from "./payForCart";
import LibraryCard from "./LibraryCard";
/**
 * The checkout page (route /checkout, for logged-in shoppers): the address form on one side, what
 * is being bought on the other. "Pay" starts the order, opens Razorpay's window and, once the server
 * has checked the payment, shows the order as placed. The cart is read again on arrival, so the
 * prices and stock shown are the server's, and again after a refused or finished payment.
 */
export default function Checkout() {
    usePageTitle("Checkout");
    const items = useCartStore((state) => state.items);
    const totals = useCartStore((state) => state.totals);
    const showCart = useCartDrawer((state) => state.show);
    const [ready, setReady] = useState(false);
    const [placed, setPlaced] = useState(null);

    useEffect(() => {
        useCartStore.getState().load().finally(() => setReady(true));
    }, []);

    async function pay(address) {
        let order;
        try {
            order = await payForCart(address);
        } catch (error) {
            // a book may have sold out meanwhile: show the cart as it really is
            if (error.status === 409) useCartStore.getState().load();
            throw error;
        }
        if (!order) return; // closed the window without paying
        useCartStore.getState().load(); // the server has emptied the cart
        setPlaced(order);
    }

    if (placed) {
        return (
            <div className="mx-auto max-w-[760px] px-6 py-14">
                <h1 className="font-display text-[clamp(34px,4.6vw,58px)] font-black leading-[.98] tracking-[-.035em]">Order placed</h1>
                <p className="mt-4 font-mono text-sm text-mute">Order {placed.orderNumber}</p>
                <h1 className="font-display text-[clamp(34px,4.6vw,58px)] font-black leading-[.98] tracking-[-.035em]">Order placed</h1>
                <p className="mt-4 font-mono text-sm text-mute">Order {placed.orderNumber}</p>
                <div className="mt-6">
                    <LibraryCard order={placed} />
                </div>
                <Link to="/shop" className={`${buttonVariants()} mt-6 w-full justify-center`}>
                    Keep reading
                </Link>
            </div>
        );
    }
    if (!ready) {
        return (
            <div className="py-24 text-center">
                <Spinner />
            </div>
        );
    }
    if (items.length === 0) {
        return (
            <div className="mx-auto max-w-[760px] px-6 py-14">
                <EmptyState
                    title="Your cart is empty"
                    action={
                        <Link to="/shop" className={buttonVariants()}>
                            Browse the shop
                        </Link>
                    }
                >
                    Add a book to your cart, then come back to pay.
                </EmptyState>
            </div>
        );
    }

    const trouble = items.some((item) => item.unavailable || item.qty > item.availableQty);
    return (
        <div className="mx-auto max-w-wrap px-6 py-14">
            <h1 className="font-display text-[clamp(34px,4.6vw,58px)] font-black leading-[.98] tracking-[-.035em]">Checkout</h1>
            <div className="mt-10 grid grid-cols-[1fr_minmax(0,380px)] items-start gap-14 lt900:grid-cols-1">
                <section aria-label="Delivery address">
                    <h2 className="mb-5 font-display text-2xl font-extrabold">Where should we send it?</h2>
                    <AddressForm submitLabel={`Pay ${formatPrice(totals.totalPaise)}`} onSubmit={pay} />
                </section>
                <aside aria-label="Your order" className="bg-[#fffdf6] px-5 py-6 font-mono text-[12.5px] leading-[1.4] text-k shadow-hard">
                    <ul className="mb-4 border-b-[1.5px] border-dashed border-k/35 pb-3">
                        {items.map((item) => (
                            <li key={item.bookId} className="flex justify-between gap-4 py-1.5">
                                <span>
                                    {item.book?.title ?? "A book that is no longer sold"}
                                    {!item.unavailable && <span className="text-[#6b6660]"> × {item.qty}</span>}
                                </span>
                                <span>{item.unavailable ? "—" : formatPrice(item.lineTotalPaise)}</span>
                            </li>
                        ))}
                    </ul>
                    <ReceiptTotals totals={totals} />
                    {trouble && (
                        <div className="mt-4 border-t-[1.5px] border-dashed border-k/35 pt-3">
                            <p className="font-bold">Some books are no longer available in that quantity.</p>
                            <Button variant="small" onClick={showCart} className="mt-2 !border-k !text-k">
                                Review your cart
                            </Button>
                        </div>
                    )}
                </aside>
            </div>
        </div>
    );
}