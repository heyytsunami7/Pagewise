import BookCard from "@/components/book/BookCard";
import MarginNote from "@/components/MarginNote";
import SectionHeading from "@/components/SectionHeading";
import EmptyState from "@/components/ui/empty-state";
import Skeleton from "@/components/ui/skeleton";
import { useFetch } from "@/hooks/useFetch";

const GRID = "grid grid-cols-5 gap-x-6 gap-y-[30px] px-1.5 py-2.5 lt1000:grid-cols-3 lt700:grid-cols-2";

/**
 * "Best sellers", Chapter 4 (spec 5.7): the five books that sold the most copies
 * (GET /books/best-sellers), each with a numbered bookmark ribbon. Until there are sales, the
 * server fills the list with the featured books, so it is never empty on a working shop.
 * The section is left out if the shop cannot be reached.
 */
export default function BestSellers() {
    const { data, error } = useFetch("/books/best-sellers", { limit: 5 });
    const books = data?.books ?? [];
    if (error) return null;

    return (
        <section id="best" aria-label="Best sellers" className="py-[84px] pb-[92px] lt700:py-[50px]">
            <div className="mx-auto max-w-wrap px-6">
                <SectionHeading
                    chapter="Chapter 4"
                    title={<>Best <em className="wavy">sellers</em></>}
                    note={<MarginNote className="right-[150px] top-0.5">what everyone is reading</MarginNote>}
                    more={{ to: "/shop", label: "See all books" }}
                />
                {data && books.length === 0 ? (
                    <EmptyState title="No best sellers yet">Check back soon.</EmptyState>
                ) : (
                    <div className={GRID}>
                        {!data
                            ? Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="aspect-[2/3]" />)
                            : books.map((book, i) => <BookCard key={book._id} book={book} index={i} rank={i + 1} />)}
                    </div>
                )}
            </div>
        </section>
    );
}