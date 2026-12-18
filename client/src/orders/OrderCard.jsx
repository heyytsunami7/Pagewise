import LibraryCard from "@/checkout/LibraryCard";
import { formatPrice } from "@/utils/formatPrice";

const STATUS_LABEL = { paid: "Paid", shipped: "Shipped", delivered: "Delivered" };

/**
 * One past order: its number, the day it was placed, its status and total, above its library card.
 *   <OrderCard order={order} />
 * order is a paid order from the API (orderNumber, status, createdAt, totals, items, shippingAddress).
 */
export default function OrderCard({ order }) {
    const placedOn = new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
    return (
        <article aria-label={`Order ${order.orderNumber}`}>
            <header className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <h2 className="font-mono text-sm font-bold leading-[normal]">Order {order.orderNumber}</h2>
                <p className="font-mono text-[13px] leading-[normal] text-mute">
                    {placedOn} · {STATUS_LABEL[order.status] ?? order.status} · {formatPrice(order.totals.totalPaise)}
                </p>
            </header>
            <LibraryCard order={order} />
        </article>
    );
}