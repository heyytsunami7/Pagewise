import { Link, useLoaderData, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { updateBook } from "@/api/adminBooks";
import { usePageTitle } from "@/hooks/usePageTitle";
import { bookChanges, bookToForm } from "@/schemas/book";
import BookForm from "./BookForm";

// Route /admin/books/:id/edit. The router's loader (adminBookLoader) has already fetched the book,
// and sends a missing or malformed id to the error page. Only the changed fields are sent.
export default function EditBook() {
    const book = useLoaderData();
    usePageTitle(`Edit ${book.title}`);
    const navigate = useNavigate();

    async function save(data) {
        const changes = bookChanges(book, data);
        if (Object.keys(changes).length === 0) {
            toast("Nothing was changed");
        } else {
            await updateBook(book._id, changes);
            toast.success(`Saved “${data.title}”`);
        }
        navigate("/admin/books");
    }

    return (
        <div>
            <Link to="/admin/books" className="font-mono text-[13px] font-bold uppercase tracking-[.05em] text-mute hover:text-ink">
                &larr; All books
            </Link>
            <h1 className="mb-2 mt-3 font-display text-[clamp(32px,4vw,48px)] font-black leading-none tracking-[-.03em]">Edit book</h1>
            {book.isActive === false && <p className="mb-6 font-mono text-[13px] font-bold uppercase text-mute">Archived: hidden from the shop until restored</p>}
            <div className="mt-8">
                <BookForm initial={bookToForm(book)} submitLabel="Save changes" onSubmit={save} />
            </div>
        </div>
    );
}