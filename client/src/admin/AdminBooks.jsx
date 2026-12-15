import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import BookCover from "@/components/book/BookCover";
import StockBadge from "@/components/StockBadge";
import { Button, buttonVariants } from "@/components/ui/button";
import Chip from "@/components/ui/chip";
import EmptyState from "@/components/ui/empty-state";
import ErrorState from "@/components/ui/error-state";
import Pagination from "@/components/ui/pagination";
import Skeleton from "@/components/ui/skeleton";
import { CATEGORIES } from "@/constants";
import { useDebounce } from "@/hooks/useDebounce";
import { useFetch } from "@/hooks/useFetch";
import { usePageTitle } from "@/hooks/usePageTitle";
import { cn } from "@/lib/utils";
import { ADMIN_PAGE_SIZE, ADMIN_SORT_OPTIONS, STATUS_OPTIONS, adminApiQuery, readAdminParams, withAdminParams } from "@/utils/adminBooksQuery";
import { formatPrice } from "@/utils/formatPrice";
import BookActions from "./BookActions";

const SELECT =
    "rounded-pill border-2.5 border-ink bg-card py-2 pl-4 pr-3 font-display text-[15px] font-bold normal-case leading-[normal] tracking-normal text-ink shadow-hard-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acc";
const TH = "px-4 py-3 text-left font-mono text-xs font-bold uppercase leading-[normal] tracking-[.08em]";
const TD = "px-4 py-3 align-middle";

// The admin's list of books (route /admin/books). Search, status, category, sort and page live in
// the address, like the shop, so a view can be bookmarked and the back button works.
export default function AdminBooks() {
    usePageTitle("Books");
    const [params, setParams] = useSearchParams();
    const state = readAdminParams(params);
    const { data, error, loading, refetch } = useFetch("/admin/books", adminApiQuery(state));
    const change = (changes) => setParams(withAdminParams(params, changes));

    // The search box types freely and updates the address 300 ms after the last key. The ref lets
    // the two effects read the latest address without running again every time it changes.
    const [text, setText] = useState(state.q);
    const debounced = useDebounce(text, 300);
    const latest = useRef();
    latest.current = { q: state.q, debounced, change, setText };
    useEffect(() => {
        const q = debounced.trim();
        if (q !== latest.current.q) latest.current.change({ q });
    }, [debounced]);
    // the back button or "Clear search" changes the address: show it in the box
    useEffect(() => {
        if (latest.current.q !== latest.current.debounced.trim()) latest.current.setText(latest.current.q);
    }, [state.q]);

    const books = data?.books ?? [];
    // after a change: reload, or step back a page if that was the last book on this one
    const reload = () => (books.length === 1 && state.page > 1 ? change({ page: state.page - 1 }) : refetch());
    const filtered = state.q || state.category || state.status !== "active";
    let summary = "Loading books…";
    if (data) summary = `${data.total} ${data.total === 1 ? "book" : "books"}`;

    return (
        <div>
            <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="font-display text-[clamp(32px,4vw,48px)] font-black leading-none tracking-[-.03em]">Books</h1>
                <Link to="/admin/books/new" className={buttonVariants()}>
                    + Add a book
                </Link>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
                <input
                    type="search"
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    placeholder="Search title, author or ISBN"
                    aria-label="Search books"
                    maxLength={100}
                    className="w-[300px] max-w-full rounded-pill border-2.5 border-ink bg-card px-5 py-2.5 font-display text-[15px] font-bold leading-[normal] text-ink shadow-hard-sm placeholder:font-medium placeholder:text-mute focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acc"
                />
                <div role="group" aria-label="Status" className="flex flex-wrap gap-2.5">
                    {STATUS_OPTIONS.map(({ value, label }) => (
                        <Chip key={value} variant="tab" aria-pressed={state.status === value} onClick={() => change({ status: value })}>
                            {label}
                        </Chip>
                    ))}
                </div>
                <label className="flex items-center gap-2 font-mono text-[13px] font-bold uppercase tracking-[.04em]">
                    Category
                    <select value={state.category} onChange={(event) => change({ category: event.target.value })} className={SELECT}>
                        <option value="">All</option>
                        {CATEGORIES.map((category) => (
                            <option key={category} value={category}>
                                {category}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="flex items-center gap-2 font-mono text-[13px] font-bold uppercase tracking-[.04em]">
                    Sort
                    <select value={state.sort} onChange={(event) => change({ sort: event.target.value })} className={SELECT}>
                        {ADMIN_SORT_OPTIONS.map(({ value, label }) => (
                            <option key={value} value={value}>
                                {label}
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            <p role="status" className="mb-4 mt-6 flex flex-wrap items-center gap-3 font-mono text-[13px] leading-[normal] text-mute">
                {summary}
                {filtered && (
                    <Button variant="small" onClick={() => setParams({})}>
                        Clear filters
                    </Button>
                )}
            </p>

            {error && !data ? (
                <ErrorState message={error.message} onRetry={refetch} />
            ) : !data ? (
                <div className="grid gap-3">
                    {Array.from({ length: 8 }, (_, i) => (
                        <Skeleton key={i} className="h-[72px]" />
                    ))}
                </div>
            ) : books.length === 0 ? (
                <EmptyState title="No books match that">Try a shorter search, or take a filter off.</EmptyState>
            ) : (
                <>
                    {error && <ErrorState className="mb-6" message={error.message} onRetry={refetch} />}
                    <div className={cn("overflow-x-auto border-2.5 border-ink bg-card shadow-hard transition-opacity", loading && "opacity-60")} aria-busy={loading}>
                        <table className="w-full min-w-[860px] border-collapse">
                            <thead className="bg-ink text-paper">
                                <tr>
                                    <th scope="col" className={TH}>Book</th>
                                    <th scope="col" className={TH}>Category</th>
                                    <th scope="col" className={cn(TH, "text-right")}>Price</th>
                                    <th scope="col" className={TH}>Stock</th>
                                    <th scope="col" className={TH}>Status</th>
                                    <th scope="col" className={TH}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {books.map((book) => (
                                    <tr key={book._id} className="border-t-2 border-ink/20 first:border-t-0">
                                        <td className={TD}>
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 shrink-0">
                                                    <BookCover book={book} decorative className="border-2 shadow-none" />
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="font-display text-base font-extrabold leading-tight">{book.title}</p>
                                                    <p className="font-mono text-xs leading-[normal] text-mute">{book.authors?.join(", ")}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className={cn(TD, "font-mono text-[13px]")}>{book.category}</td>
                                        <td className={cn(TD, "text-right font-mono text-sm font-bold")}>{formatPrice(book.pricePaise)}</td>
                                        <td className={TD}>
                                            <StockBadge stock={book.stock} />
                                        </td>
                                        <td className={TD}>
                                            <span
                                                className={cn(
                                                    "inline-block rounded-pill border-2 border-ink px-3 py-0.5 font-mono text-[12.5px] font-semibold uppercase leading-[normal] tracking-[.06em]",
                                                    book.isActive === false && "border-dashed text-mute",
                                                )}
                                            >
                                                {book.isActive === false ? "Archived" : "Active"}
                                            </span>
                                        </td>
                                        <td className={TD}>
                                            <div className="flex items-center gap-3">
                                                <Link
                                                    to={`/admin/books/${book._id}/edit`}
                                                    aria-label={`Edit ${book.title}`}
                                                    className="border-b-2 border-current font-mono text-[13px] font-bold uppercase leading-[normal] tracking-[.05em] hover:text-hot"
                                                >
                                                    Edit
                                                </Link>
                                                <BookActions book={book} onDone={reload} />
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <p className="mt-3 font-mono text-xs text-mute">
                        Page {data.page} of {data.totalPages} · {ADMIN_PAGE_SIZE} per page
                    </p>
                    <Pagination page={data.page} totalPages={data.totalPages} onChange={(page) => change({ page })} className="mt-8" />
                </>
            )}
        </div>
    );
}