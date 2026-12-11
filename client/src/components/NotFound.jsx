import { Link } from "react-router-dom";
import EmptyState from "@/components/ui/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { usePageTitle } from "@/hooks/usePageTitle";

/**
 * "This is not on our shelves": for an address that matches no page, or a book that does not exist.
 *   <NotFound />                                   the page is missing
 *   <NotFound title="Book not found">...</NotFound> custom words
 */
export default function NotFound({ title = "Page not found", children = "That page isn't on our shelves." }) {
    usePageTitle(title);
    return (
        <div className="mx-auto max-w-wrap px-6 py-20">
            <EmptyState
                title={title}
                action={
                    <div className="flex flex-wrap justify-center gap-3">
                        <Link to="/shop" className={buttonVariants()}>
                            Browse the shop
                        </Link>
                        <Link to="/" className={buttonVariants({ variant: "small" })}>
                            Home
                        </Link>
                    </div>
                }
            >
                {children}
            </EmptyState>
        </div>
    );
}