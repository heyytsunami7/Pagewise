import { useState } from "react";
import toast from "react-hot-toast";
import { deleteBook, restoreBook } from "@/api/adminBooks";
import { Button } from "@/components/ui/button";

const DANGER = "border-bad text-bad enabled:hover:bg-bad enabled:hover:text-white";

/**
 * The buttons at the end of a book's row. An active book has Delete, which asks "Sure?" first
 * (the server deletes a book nobody ordered, and archives one that was ordered, and says which).
 * An archived book has Restore. onDone runs after a change went through, so the list can reload.
 */
export default function BookActions({ book, onDone }) {
    const [confirming, setConfirming] = useState(false);
    const [busy, setBusy] = useState(false);

    async function run(action) {
        setBusy(true);
        try {
            toast.success(await action());
            setConfirming(false);
            onDone();
        } catch (error) {
            toast.error(error.message || "Something went wrong");
        } finally {
            setBusy(false);
        }
    }

    const remove = () =>
        run(async () => {
            const { archived } = await deleteBook(book._id);
            return archived ? `“${book.title}” has orders, so it was archived instead` : `Deleted “${book.title}”`;
        });
    const restore = () =>
        run(async () => {
            await restoreBook(book._id);
            return `Restored “${book.title}”`;
        });

    if (book.isActive === false) {
        return (
            <Button variant="small" disabled={busy} onClick={restore} aria-label={`Restore ${book.title}`}>
                Restore
            </Button>
        );
    }
    if (!confirming) {
        return (
            <Button variant="small" className={DANGER} onClick={() => setConfirming(true)} aria-label={`Delete ${book.title}`}>
                Delete
            </Button>
        );
    }
    return (
        <div role="group" aria-label={`Delete ${book.title}?`} className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold uppercase leading-[normal] text-bad">Sure?</span>
            <Button variant="small" className={DANGER} disabled={busy} onClick={remove}>
                Yes, delete
            </Button>
            <Button variant="small" disabled={busy} onClick={() => setConfirming(false)}>
                Cancel
            </Button>
        </div>
    );
}