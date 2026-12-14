import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import BookCard from "@/components/book/BookCard";
import SectionHeading from "@/components/SectionHeading";
import { Button } from "@/components/ui/button";
import EmptyState from "@/components/ui/empty-state";
import ErrorState from "@/components/ui/error-state";
import Pagination from "@/components/ui/pagination";
import Skeleton from "@/components/ui/skeleton";
import { useFetch } from "@/hooks/useFetch";
import { usePageTitle } from "@/hooks/usePageTitle";
import { PAGE_SIZE, readShopParams, shopApiQuery, withShopParams } from "@/utils/shopQuery";
import ShopFilters from "@/shop/ShopFilters";
import FilterDrawer from "@/shop/FilterDrawer";
const GRID = "grid grid-cols-4 gap-x-7 gap-y-14 lt1000:grid-cols-3 lt700:grid-cols-2";

// The whole catalogue (route /shop). Search, category, sort, stock and page all live in the
// address, so every view can be bookmarked and the back button works. The navbar's search box
// sends visitors here with ?q=.
export default function Shop() {
  const [params, setParams] = useSearchParams();
  const state = readShopParams(params);
  const { data, error, loading, refetch } = useFetch("/books", shopApiQuery(state));
  usePageTitle(state.q ? `Search: ${state.q}` : "Shop");

  const change = (changes) => setParams(withShopParams(params, changes));
  // a new page of results starts at the top
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [state.page]);

  const books = data?.books ?? [];
  const filtered = state.q || state.category || state.inStock;
  let status = "Loading books…";
  if (data) status = `${data.total} ${data.total === 1 ? "book" : "books"}${state.q ? ` for “${state.q}”` : ""}`;

  return (
    <div className="mx-auto max-w-wrap px-6 py-14">
      <SectionHeading
        chapter="The shelves"
        title={<>All <em className="wavy">books</em></>}
        sub="Search, filter and sort the whole catalogue."
      />
      <ShopFilters state={state} onChange={change} className="lt700:hidden" />
      <FilterDrawer state={state} onChange={change} total={data?.total} />
      <p role="status" className="mb-6 flex flex-wrap items-center gap-3 font-mono text-[13px] leading-[normal] text-mute">
        {status}
        {state.q && (
          <Button variant="small" onClick={() => change({ q: "" })}>
            Clear search
          </Button>
        )}
      </p>

      {error && !data ? (
        <ErrorState message={error.message} onRetry={refetch} />
      ) : !data ? (
        <div className={GRID}>
          {Array.from({ length: PAGE_SIZE }, (_, i) => (
            <Skeleton key={i} className="aspect-[2/3]" />
          ))}
        </div>
      ) : books.length === 0 ? (
        <EmptyState
          title="No books match that"
          action={
            filtered && (
              <Button variant="small" onClick={() => setParams({})}>
                Clear filters
              </Button>
            )
          }
        >
          Try a shorter search, or take a filter off.
        </EmptyState>
      ) : (
        <>
          {error && <ErrorState className="mb-8" message={error.message} onRetry={refetch} />}
          <div className={`${GRID} transition-opacity ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
            {books.map((book, i) => (
              <BookCard key={book._id} book={book} index={i} />
            ))}
          </div>
          <Pagination page={data.page} totalPages={data.totalPages} onChange={(page) => change({ page })} className="mt-16" />
        </>
      )}
    </div>
  );
}