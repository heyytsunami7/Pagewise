import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { createBook } from "@/api/adminBooks";
import { usePageTitle } from "@/hooks/usePageTitle";
import { EMPTY_BOOK_FORM } from "@/schemas/book";
import BookForm from "./BookForm";

// Route /admin/books/new. A saved book sends the admin back to the list.
export default function AddBook() {
    usePageTitle("Add a book");
    const navigate = useNavigate();

    async function add(data) {
        const book = await createBook(data);
        toast.success(`Added “${book.title}”`);
        navigate("/admin/books");
    }

    return (
        <div>
            <Link to="/admin/books" className="font-mono text-[13px] font-bold uppercase tracking-[.05em] text-mute hover:text-ink">
                &larr; All books
            </Link>
            <h1 className="mb-8 mt-3 font-display text-[clamp(32px,4vw,48px)] font-black leading-none tracking-[-.03em]">Add a book</h1>
            <BookForm initial={EMPTY_BOOK_FORM} submitLabel="Add book" onSubmit={add} />
        </div>
    );
}