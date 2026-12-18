import { Navigate, useLocation } from "react-router-dom";
import Spinner from "@/components/ui/spinner";
import { useAuthStore } from "@/store/authStore";

// Pages for logged-in shoppers (checkout). Wait for loading, so a refresh never flashes a redirect.
// A visitor who is not logged in goes to the login page and comes back here afterwards.
// The API checks the login again on every request; this only keeps the screens out of sight.
export default function UserRoute({ children }) {
    const user = useAuthStore((s) => s.user);
    const loading = useAuthStore((s) => s.loading);
    const location = useLocation();

    if (loading) {
        return (
            <div className="py-24 text-center">
                <Spinner />
            </div>
        );
    }
    if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
    return children;
}