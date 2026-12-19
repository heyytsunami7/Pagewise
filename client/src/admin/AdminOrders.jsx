import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { setOrderStatus } from "@/api/adminOrders";
import { Button } from "@/components/ui/button";
import Chip from "@/components/ui/chip";
import EmptyState from "@/components/ui/empty-state";
import ErrorState from "@/components/ui/error-state";
import Pagination from "@/components/ui/pagination";
import Skeleton from "@/components/ui/skeleton";
import { useFetch } from "@/hooks/useFetch";
import { usePageTitle } from "@/hooks/usePageTitle";
import { cn } from "@/lib/utils";
import { formatPrice } from "@/utils/formatPrice";

const PAGE_SIZE = 20;
// "to ship" is what the server calls paid; "refund" is a cancelled order that was paid for
const FILTERS = [
    { value: "all", label: "All" },
    { value: "paid", label: "To ship" },
    { value: "shipped", label: "Shipped" },
    { value: "delivered", label: "Delivered" },
    { value: "refund", label: "Refund needed" },
];
const STATUS_LABEL = { paid: "To ship", shipped: "Shipped", delivered: "Delivered", cancelled: "Refund needed" };
// the one step each order can take, and the button for it
const NEXT = { paid: { status: "shipped", label: "Mark shipped" }, shipped: { status: "delivered", label: "Mark delivered" } };
const TH = "px-4 py-3 text-left font-mono text-xs font-bold uppercase leading-[normal] tracking-[.08em]";
const TD = "px-4 py-3 align-top";

const readPage = (params) => {
    const page = Number(params.get("page"));
    return Number.isInteger(page) && page >= 1 && page <= 1000 ? page : 1;
};

/**
 * The admin's list of orders (route /admin/orders), newest first. The filter and page live in the
 * address (?status=paid&page=2). Each order has the one button that moves it a step on.
 */
export default function AdminOrders() {
    usePageTitle("Orders");
    const [params, setParams] = useSearchParams();
    const page = readPage(params);
    const status = FILTERS.some((filter) => filter.value === params.get("status")) ? params.get("status") : "all";
    const { data, error, loading, refetch } = useFetch("/admin/orders", { page, limit: PAGE_SIZE, status });
    const [busy, setBusy] = useState(null); // the order number being changed
    const change = (next) => {
        const out = {};
        if (next.status !== "all") out.status = next.status;
        if (next.page > 1) out.page = String(next.page);
        setParams(out);
    };

    async function advance(order) {
        setBusy(order.orderNumber);
        try {
            await setOrderStatus(order.orderNumber, NEXT[order.status].status);
            toast.success(`Order ${order.orderNumber} is now ${NEXT[order.status].status}`);
            refetch();
        } catch (failure) {
            toast.error(failure.message || "Something went wrong");
            refetch(); // someone else may have moved it: show what it is now
        } finally {
            setBusy(null);
        }
    }

    const orders = data?.orders ?? [];
    return (
        <div>
            <h1 className="font-display text-[clamp(32px,4vw,48px)] font-black leading-none tracking-[-.03em]">Orders</h1>
            <div role="group" aria-label="Status" className="mt-6 flex flex-wrap gap-2.5">
                {FILTERS.map(({ value, label }) => (
                    <Chip key={value} variant="tab" aria-pressed={status === value} onClick={() => change({ status: value, page: 1 })}>
                        {label}
                    </Chip>
                ))}
            </div>
            <p role="status" className="mb-4 mt-6 font-mono text-[13px] leading-[normal] text-mute">
                {data ? `${data.total} ${data.total === 1 ? "order" : "orders"}` : "Loading orders…"}
            </p>

            {error && !data ? (
                <ErrorState message={error.message} onRetry={refetch} />
            ) : !data ? (
                <div className="grid gap-3">
                    {Array.from({ length: 6 }, (_, i) => (
                        <Skeleton key={i} className="h-[72px]" />
                    ))}
                </div>
            ) : orders.length === 0 ? (
                <EmptyState title="No orders here">Nothing matches that filter yet.</EmptyState>
            ) : (
                <>
                    {error && <ErrorState className="mb-6" message={error.message} onRetry={refetch} />}
                    <div className={cn("overflow-x-auto border-2.5 border-ink bg-card shadow-hard transition-opacity", loading && "opacity-60")} aria-busy={loading}>
                        <table className="w-full min-w-[900px] border-collapse">
                            <thead className="bg-ink text-paper">
                                <tr>
                                    <th scope="col" className={TH}>Order</th>
                                    <th scope="col" className={TH}>Ship to</th>
                                    <th scope="col" className={TH}>Books</th>
                                    <th scope="col" className={cn(TH, "text-right")}>Total</th>
                                    <th scope="col" className={TH}>Status</th>
                                    <th scope="col" className={TH}>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {orders.map((order) => {
                                    const next = NEXT[order.status];
                                    const { name, phone, line1, line2, city, state, pincode } = order.shippingAddress;
                                    return (
                                        <tr key={order.orderNumber} className="border-t-2 border-ink/20 first:border-t-0">
                                            <td className={TD}>
                                                <p className="font-mono text-sm font-bold">{order.orderNumber}</p>
                                                <p className="font-mono text-xs text-mute">
                                                    {new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                                                </p>
                                            </td>
                                            <td className={cn(TD, "font-mono text-[13px] leading-snug")}>
                                                <p className="font-bold">{name}</p>
                                                <p>{[line1, line2, city, state, pincode].filter(Boolean).join(", ")}</p>
                                                <p className="text-mute">{phone}</p>
                                            </td>
                                            <td className={cn(TD, "font-display text-sm font-bold leading-snug")}>
                                                {order.items.map((item) => (
                                                    <p key={item.bookId}>
                                                        {item.title} ×{item.qty}
                                                    </p>
                                                ))}
                                            </td>
                                            <td className={cn(TD, "text-right font-mono text-sm font-bold")}>{formatPrice(order.totals.totalPaise)}</td>
                                            <td className={TD}>
                                                <span className="inline-block rounded-pill border-2 border-ink px-3 py-0.5 font-mono text-[12.5px] font-semibold uppercase leading-[normal] tracking-[.06em]">
                                                    {STATUS_LABEL[order.status] ?? order.status}
                                                </span>
                                            </td>
                                            <td className={TD}>
                                                {next && (
                                                    <Button
                                                        variant="small"
                                                        disabled={busy === order.orderNumber}
                                                        onClick={() => advance(order)}
                                                        aria-label={`${next.label}: order ${order.orderNumber}`}
                                                    >
                                                        {next.label}
                                                    </Button>
                                                )}
                                                {order.status === "cancelled" && (
                                                    <p className="font-mono text-xs leading-snug text-mute">Refund {order.payment?.razorpayPaymentId} in Razorpay</p>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                    <p className="mt-3 font-mono text-xs text-mute">
                        Page {data.page} of {data.totalPages} · {PAGE_SIZE} per page
                    </p>
                    <Pagination page={data.page} totalPages={data.totalPages} onChange={(next) => change({ status, page: next })} className="mt-8" />
                </>
            )}
        </div>
    );
}