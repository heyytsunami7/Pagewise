import BookCard from "@/components/book/BookCard";
import MarginNote from "@/components/MarginNote";
import SectionHeading from "@/components/SectionHeading";
import TornEdge from "@/components/TornEdge";
import EmptyState from "@/components/ui/empty-state";
import Skeleton from "@/components/ui/skeleton";
import { useFetch } from "@/hooks/useFetch";

/**
 * "New arrivals", Chapter 3 (spec 5.6): a tinted section with torn edges and a row of the
 * newest books (GET /books/new) that you scroll sideways. Each card wears a "New" stamp.
 * The section is left out if the shop cannot be reached.
 */
export default function NewArrivals() {
    const { data, error } = useFetch("/books/new", { limit: 8 });
    const books = data?.books ?? [];
    if (error) return null;

    return (
        <section id="new" aria-label="New arrivals" className="relative bg-tint py-[84px] pb-[92px] lt700:py-[50px]">
            <TornEdge side="top" layers={["butter", "paper"]} seed={67} />
            <TornEdge side="bottom" layers={["apricot", "paper"]} seed={79} />
            <div className="relative z-[5] mx-auto max-w-wrap px-6">
                <SectionHeading
                    chapter="Chapter 3"
                    title={<>New <em className="wavy">arrivals</em></>}
                    note={<MarginNote className="right-[190px] top-0.5">just on the shelf!</MarginNote>}
                    more={{ to: "/shop", label: "See all books" }}
                />
                {data && books.length === 0 ? (
                    <EmptyState title="No new arrivals yet">Check back soon.</EmptyState>
                ) : (
                    <ul aria-label="New arrivals, scrolls sideways" tabIndex={0} className="flex snap-x snap-mandatory gap-7 overflow-x-auto px-2 pb-[30px] pt-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        {!data
                            ? Array.from({ length: 5 }, (_, i) => (
                                <li key={i} className="w-[210px] flex-none">
                                    <Skeleton className="aspect-[2/3]" />
                                </li>
                            ))
                            : books.map((book, i) => (
                                <li key={book._id} className="w-[210px] flex-none snap-start">
                                    <BookCard book={book} index={i} isNew surface="tint" />
                                </li>
                            ))}
                    </ul>
                )}
            </div>
        </section>
    );
}