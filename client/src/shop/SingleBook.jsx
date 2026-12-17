import { useLoaderData } from "react-router-dom";
import BookCard from "@/components/book/BookCard";
import BookCover from "@/components/book/BookCover";
import PriceTag from "@/components/PriceTag";
import StockBadge from "@/components/StockBadge";
import SectionHeading from "@/components/SectionHeading";
import Skeleton from "@/components/ui/skeleton";
import { buttonVariants } from "@/components/ui/button";
import { useFetch } from "@/hooks/useFetch";
import { usePageTitle } from "@/hooks/usePageTitle";
import { stockStatus } from "@/utils/stock";
import AddToCart from "@/cart/AddToCart";
// More books like this one. It is a bonus: while it loads we show shelves of grey blocks,
// and if it fails or finds nothing the section is simply not shown.
function RelatedBooks({ bookId }) {
  const { data, loading } = useFetch(`/books/${bookId}/related`);
  const books = data?.books ?? [];
  if (!loading && books.length === 0) return null;

  return (
    <section className="mt-24" aria-label="More like this">
      <SectionHeading chapter="Keep reading" title={<>More like <em className="wavy">this</em></>} />
      <div className="grid grid-cols-4 gap-x-7 gap-y-14 lt1000:grid-cols-3 lt700:grid-cols-2">
        {loading && books.length === 0
          ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="aspect-[2/3]" />)
          : books.map((book, i) => <BookCard key={book._id} book={book} index={i} />)}
      </div>
    </section>
  );
}

// The page for one book (route /book/:id). The router's bookLoader has already fetched the book.
export default function SingleBook() {
  const book = useLoaderData();
  usePageTitle(book.title);
  const soldOut = stockStatus(book.stock).key === "out";
  const facts = [
    book.pageCount && `${book.pageCount} pages`,
    book.publishedYear && `Published ${book.publishedYear}`,
    book.isbn && `ISBN ${book.isbn}`,
  ].filter(Boolean);

  return (
    <div className="mx-auto max-w-wrap px-6 py-14">
      <div className="grid grid-cols-[minmax(0,340px)_1fr] gap-14 lt900:grid-cols-1">
        <div data-book-cover="" className="relative mx-auto w-full max-w-[340px] self-start">
          <span aria-hidden="true" className="washi" />
          <BookCover book={book} soldOut={soldOut} />
          <span aria-hidden="true" className="plank" />
        </div>
        <div>
          {book.category && (
            <span className="mb-1.5 block font-serif text-[22px] font-semibold italic leading-[normal] tracking-[.02em] text-hot before:mr-2.5 before:inline-block before:h-0.5 before:w-7 before:bg-current before:align-middle before:content-['']">
              {book.category}
            </span>
          )}
          <h1 className="font-display text-[clamp(34px,4.6vw,58px)] font-black leading-[.98] tracking-[-.035em]">{book.title}</h1>
          <p className="mt-3 font-mono text-sm text-mute">by {book.authors?.join(", ")}</p>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <PriceTag paise={book.pricePaise} className="text-[34px]" />
            <StockBadge stock={book.stock} />
          </div>
          <p className="mt-8 max-w-[62ch] font-serif text-xl leading-[1.55]">{book.description}</p>
          {facts.length > 0 && <p className="mt-6 font-mono text-[12.5px] leading-[normal] text-mute">{facts.join("  ·  ")}</p>}
          <AddToCart book={book} />
          {book.readUrl && (
            <a
              href={book.readUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`${buttonVariants()} mt-8`}
            >
              Read it online
            </a>
          )}
        </div>
      </div>
      <RelatedBooks bookId={book._id} />
    </div>
  );
}