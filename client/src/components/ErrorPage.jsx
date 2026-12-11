import { isRouteErrorResponse, useRouteError } from "react-router-dom";
import ErrorState from "@/components/ui/error-state";
import NotFound from "@/components/NotFound";

/**
 * The route errorElement: what a visitor sees when a page's loader fails or a page crashes.
 *   a 404 (an unknown address, or a book that does not exist)  ->  the "not on our shelves" page
 *   anything else                                              ->  a stamped error notice with Try again
 * It is shown inside the app layout, so the navbar and footer stay.
 */
export default function ErrorPage() {
    const error = useRouteError();
    const status = isRouteErrorResponse(error) ? error.status : error?.status;

    if (status === 404) {
        return isRouteErrorResponse(error) ? <NotFound /> : <NotFound title="Book not found">That book isn&apos;t on our shelves.</NotFound>;
    }
    return (
        <div className="mx-auto max-w-wrap px-6 py-20">
            <ErrorState message={error?.message || "An unexpected error happened."} onRetry={() => window.location.reload()} />
        </div>
    );
}