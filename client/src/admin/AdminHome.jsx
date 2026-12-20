import { Link } from "react-router-dom";
import ErrorState from "@/components/ui/error-state";
import Skeleton from "@/components/ui/skeleton";
import { useFetch } from "@/hooks/useFetch";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useAuthStore } from "@/store/authStore";
import { formatPrice } from "@/utils/formatPrice";
import RevenueChart from "./RevenueChart";

const TILE =
    "block border-2.5 border-ink p-6 text-k transition-[transform,box-shadow] duration-[120ms] hover:-translate-x-1 hover:-translate-y-1 hover:shadow-hard-lg motion-reduce:transition-none";
const STAT = "border-2.5 border-ink bg-card p-5";

// One number of the shop; with `to` it is a link to the page that deals with it.
function Stat({ label, value, to }) {
    const body = (
        <>
            <p className="font-mono text-xs font-bold uppercase leading-[normal] tracking-[.08em] text-mute">{label}</p>
            <p className="mt-1 font-display text-3xl font-black leading-none">{value}</p>
        </>
    );
    return to ? (
        <Link to={to} className={`${STAT} block transition-colors hover:bg-ink hover:text-paper hover:[&>p:first-child]:text-paper`}>
            {body}
        </Link>
    ) : (
        <div className={STAT}>{body}</div>
    );
}

// The admin's first page: a welcome, the shop's numbers (money, orders to ship, books running low),
// the last 30 days of revenue, the best sellers, and the sections to go to.
export default function AdminHome() {
    usePageTitle("Admin");
    const user = useAuthStore((state) => state.user);
    const name = user?.displayName || user?.email || "admin";
    const { data, error, refetch } = useFetch("/admin/stats");

    return (
        <div>
            <h1 className="font-display text-[clamp(32px,4vw,48px)] font-black leading-none tracking-[-.03em]">Welcome, {name}</h1>
            <p className="mt-3 max-w-[56ch] font-serif text-lg italic text-mute">Look after the shelves and the orders: add books, change prices and stock, and send out what was bought.</p>

            <section aria-label="The shop in numbers" className="mt-8">
                {error && !data ? (
                    <ErrorState message={error.message} onRetry={refetch} />
                ) : !data ? (
                    <div className="grid gap-5">
                        <div className="grid grid-cols-4 gap-5 lt900:grid-cols-2">
                            {Array.from({ length: 4 }, (_, i) => (
                                <Skeleton key={i} className="h-[88px]" />
                            ))}
                        </div>
                        <Skeleton className="h-[200px]" />
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-4 gap-5 lt900:grid-cols-2">
                            <Stat label="Revenue" value={formatPrice(data.totals.revenuePaise)} />
                            <Stat label="Orders" value={data.totals.orders} to="/admin/orders" />
                            <Stat label="To ship" value={data.totals.toShip} to="/admin/orders?status=paid" />
                            <Stat label="Running low" value={data.totals.lowStockBooks} to="/admin/books?sort=stock_asc" />
                        </div>
                        <div className="mt-5 grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-5 lt900:grid-cols-1">
                            <div className={STAT}>
                                <h2 className="mb-4 font-mono text-xs font-bold uppercase leading-[normal] tracking-[.08em]">Revenue, last 30 days</h2>
                                <RevenueChart daily={data.daily} />
                            </div>
                            <div className={STAT}>
                                <h2 className="mb-4 font-mono text-xs font-bold uppercase leading-[normal] tracking-[.08em]">Best sellers</h2>
                                {data.topBooks.length === 0 ? (
                                    <p className="font-serif italic text-mute">Nothing sold yet.</p>
                                ) : (
                                    <ol className="grid gap-2">
                                        {data.topBooks.map((book) => (
                                            <li key={book.bookId} className="flex justify-between gap-3 font-display text-sm font-bold leading-snug">
                                                <span>{book.title}</span>
                                                <span className="font-mono text-xs text-mute">×{book.qty}</span>
                                            </li>
                                        ))}
                                    </ol>
                                )}
                            </div>
                        </div>
                    </>
                )}
            </section>

            <div className="mt-8 grid grid-cols-2 gap-5 lt700:grid-cols-1">
                <Link to="/admin/books" className={`${TILE} bg-peach`}>
                    <strong className="block font-display text-3xl font-black uppercase leading-none">Books</strong>
                    <span className="mt-2 block font-mono text-[12.5px] font-bold leading-[normal]">Search, edit, archive &rarr;</span>
                </Link>
                <Link to="/admin/orders" className={`${TILE} bg-acc`}>
                    <strong className="block font-display text-3xl font-black uppercase leading-none">Orders</strong>
                    <span className="mt-2 block font-mono text-[12.5px] font-bold leading-[normal]">Ship and deliver &rarr;</span>
                </Link>
            </div>
        </div>
    );
}