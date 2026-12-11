import { apiFetch, ApiError } from "./client";

/**
 * One book from the public API: resolves with the book, rejects with an ApiError.
 * A malformed id (the server answers 400 "Must be a valid book id") is reported as 404,
 * because to a visitor that address is simply a book that does not exist.
 */
export async function fetchBook(id, signal) {
    try {
        const { book } = await apiFetch(`/books/${encodeURIComponent(id)}`, { signal });
        return book;
    } catch (error) {
        if (error instanceof ApiError && error.status === 400) {
            throw new ApiError("Book not found", { status: 404, code: "NOT_FOUND" });
        }
        throw error;
    }
}

// The react-router loader for /book/:id. The page reads the book with useLoaderData(), and
// a failure goes to the route's errorElement.
export const bookLoader = ({ params, request }) => fetchBook(params.id, request.signal);