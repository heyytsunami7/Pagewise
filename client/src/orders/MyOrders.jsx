import { Link, useSearchParams } from "react-router-dom";
import { buttonVariants } from "@/components/ui/button";
import EmptyState from "@/components/ui/empty-state";
import ErrorState from "@/components/ui/error-state";
import Pagination from "@/components/ui/pagination";
import Skeleton from "@/components/ui/skeleton";
import { useFetch } from "@/hooks/useFetch";
import { usePageTitle } from "@/hooks/usePageTitle";
import { cn } from "@/lib/utils";
import OrderCard from "./OrderCard";

// the page number from the address; anything that is not a whole number from 1 to 1000 means page 1
function readPage(params) {
    const page = Number(params.get("page"));
    return Number.isInteger(page) && page >= 1 && page <= 1000 ? page : 1;
}

/**
 * The shopper's past orders (route /orders, for logged-in shoppers): a library card for each,
 * newest first, 10 to a page. The page number lives in the address (?page=2), so the back button
 * works. While the next page loads the old one stays, dimmed.
 */
export default function MyOrders() {
    usePageTitle("My orders");
    const [params, setParams] = useSearchParams();
    const page = readPage(params);
    const { data, error, loading, refetch } = useFetch("/orders", { page });
    const goTo = (next) => {
        setParams(next > 1 ? { page: String(next) } : {});
        window.scrollTo?.({ top: 0 });
    };

    let body;
    if (error && !data) {
        body = <ErrorState message={error.message} onRetry={refetch} />;
    } else if (!data) {
        body = (
            <div className="grid gap-10">
                {Array.from({ length: 2 }, (_, i) => (
                    <Skeleton key={i} className="h-[300px]" />
                ))}
            </div>
        );
    } else if (data.total === 0) {
        body = (
            <EmptyState
                title="No orders yet"
                action={
                    <Link to="/shop" className={buttonVariants()}>
                        Browse the shop
                    </Link>
                }
            >
                When you buy a book, its library card will be kept here.
            </EmptyState>
        );
    } else if (data.orders.length === 0) {
        // a page past the end (an old bookmark): lead back to the first
        body = (
            <EmptyState title="Nothing on this page" action={<Link to="/orders" className={buttonVariants()}>Back to your latest orders</Link>}>
                You have {data.total} {data.total === 1 ? "order" : "orders"} in all.
            </EmptyState>
        );
    } else {
        body = (
            <>
                {error && <ErrorState className="mb-8" message={error.message} onRetry={refetch} />}
                <div className={cn("grid gap-12 transition-opacity", loading && "opacity-60")} aria-busy={loading}>
                    {data.orders.map((order) => (
                        <OrderCard key={order.orderNumber} order={order} />
                    ))}
                </div>
                <Pagination page={data.page} totalPages={data.totalPages} onChange={goTo} className="mt-12" />
            </>
        );
    }

    return (
        <div className="mx-auto max-w-[760px] px-6 py-14">
            <h1 className="mb-10 font-display text-[clamp(34px,4.6vw,58px)] font-black leading-[.98] tracking-[-.035em]">My orders</h1>
            {body}
        </div>
    );
}