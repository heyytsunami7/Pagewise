import { apiFetch, ApiError } from "./client";

// The admin side of the books API. Every call needs a logged-in admin, and apiFetch attaches the
// token. Listing the books is done with useFetch("/admin/books", query) on the page that shows them.
const path = (id) => `/admin/books/${encodeURIComponent(id)}`;

/**
 * The whole book, archived or not, for the edit form. A malformed id (the server answers 400) is
 * reported as 404, like the public book page does.
 */
export async function getAdminBook(id, signal) {
    try {
        return (await apiFetch(path(id), { signal })).book;
    } catch (error) {
        if (error instanceof ApiError && error.status === 400) {
            throw new ApiError("Book not found", { status: 404, code: "NOT_FOUND" });
        }
        throw error;
    }
}

// The react-router loader for the edit page: /admin/books/:id/edit
export const adminBookLoader = ({ params, request }) => getAdminBook(params.id, request.signal);

// Add a book. data is what the add form collects; resolves with the new book.
export async function createBook(data) {
    return (await apiFetch("/admin/books", { method: "POST", body: data })).book;
}

// Change some fields of a book. Send only what changed; send null to remove an optional field
// (readUrl, externalUrl, isbn, pageCount, publishedYear). Resolves with the updated book.
export async function updateBook(id, changes) {
    return (await apiFetch(path(id), { method: "PATCH", body: changes })).book;
}

// Delete a book. A book that was ever ordered is archived instead. Resolves with { archived, deleted }.
export function deleteBook(id) {
    return apiFetch(path(id), { method: "DELETE" });
}

// Bring an archived book back to the shop. Resolves with the book.
export async function restoreBook(id) {
    return (await apiFetch(`${path(id)}/restore`, { method: "POST" })).book;
}