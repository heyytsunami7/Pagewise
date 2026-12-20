import { cn } from "@/lib/utils";

// Rubber-stamp tilts, one per row, over and over (spec 5.17).
const TILTS = [-4, 3, -2, 5, -3, 2];
const ROWS = 6;

// "20 DEC": the day the book is due, 2 to 4 days after the order was paid.
function dueDate(from, days) {
    const date = new Date(from);
    date.setDate(date.getDate() + days);
    return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }).toUpperCase();
}

// What the note under the card says once the admin has moved the order on; a paid order keeps the demo notice.
const NOTE = { shipped: "Shipped. It is on its way to you.", delivered: "Delivered. Happy reading!" };

// One ruled line of the card (28px, to sit on the lines of the paper).
const ROW = "flex h-7 items-center justify-between gap-2.5";

/**
 * The library card that comes after paying (spec 5.17): peach, ruled, with a punched hole.
 *   <LibraryCard order={order} />
 * order is the paid order from the API. The card shows its number (from the order number, so a
 * reload shows the same one), the shopper's name, and one ruled line per book (× copies) with a
 * rubber-stamped delivery date, padded to six lines.
 */
export default function LibraryCard({ order }) {
    const cardNumber = (parseInt(order.orderNumber.slice(-4), 16) % 9000) + 1000;
    const from = order.paidAt ?? order.createdAt ?? new Date();
    const rows = order.items.map((item, k) => ({ key: String(item.bookId), title: `${item.title}${item.qty > 1 ? ` ×${item.qty}` : ""}`, due: dueDate(from, 2 + (k % 3)), tilt: TILTS[k % TILTS.length] }));

    return (
        <section
            aria-label="Library card"
            className={cn(
                "relative border-2 border-k bg-[#ffd2c4] py-4 pl-11 pr-4 font-mono text-[13.5px] leading-7 text-k",
                "[background-image:repeating-linear-gradient(transparent_0_27px,rgba(11,11,11,.14)_27px_28px)]",
                "before:absolute before:left-[13px] before:top-[15px] before:h-[15px] before:w-[15px] before:rounded-full before:bg-paper before:shadow-[inset_0_2px_3px_rgba(0,0,0,.45)] before:content-['']",
            )}
        >
            <div className="flex justify-between text-[11.5px] tracking-[.06em] text-[#6b6660]">
                <span>CARD NO. {cardNumber}</span>
                <span>PAGEWISE</span>
            </div>
            <b className="font-bold tracking-[.05em]">LIBRARY CARD</b>
            <div className={ROW}>
                <span className="truncate">NAME: {order.shippingAddress?.name ?? "______________"}</span>
            </div>
            <div className="flex justify-between text-[11.5px] tracking-[.06em] text-[#6b6660]">
                <span>BOOK</span>
                <span>DELIVERY BY</span>
            </div>
            <ul>
                {rows.map((row) => (
                    <li key={row.key} className={ROW}>
                        <span className="truncate">{row.title}</span>
                        <span
                            style={{ transform: `rotate(${row.tilt}deg)` }}
                            className="flex-none rounded-[3px] border-2 border-k px-1.5 py-[3px] font-bold leading-none tracking-[.04em] opacity-[.88] mix-blend-multiply text-[12.5px]"
                        >
                            {row.due}
                        </span>
                    </li>
                ))}
                {Array.from({ length: Math.max(0, ROWS - rows.length) }, (_, i) => (
                    <li key={`blank-${i}`} aria-hidden="true" className={ROW} />
                ))}
            </ul>
            <p className="mt-2 text-[11.5px] leading-[1.4] text-[#6b6660]">{NOTE[order.status] ?? "Order placed. This is a demo store, so nothing will ship."}</p>
        </section>
    );
}