import { Component } from "react";
import ErrorState from "@/components/ui/error-state";

/**
 * The last safety net: if anything crashes while rendering outside a route (the router itself,
 * the toasts), show an error notice with a reload button instead of a blank white page.
 * Errors inside a page are caught earlier, by the routes' ErrorPage.
 *   <ErrorBoundary><App /></ErrorBoundary>
 */
export default class ErrorBoundary extends Component {
    state = { error: null };

    static getDerivedStateFromError(error) {
        return { error };
    }

    componentDidCatch(error, info) {
        console.error(error, info.componentStack);
    }

    render() {
        if (!this.state.error) return this.props.children;
        return (
            <div className="mx-auto max-w-wrap px-6 py-20">
                <ErrorState message="The page crashed. Reloading usually fixes it." onRetry={() => window.location.reload()} />
            </div>
        );
    }
}