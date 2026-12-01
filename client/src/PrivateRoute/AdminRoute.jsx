import { Navigate, useLocation } from "react-router-dom"
import { Spinner } from "flowbite-react"
import { useAuthStore } from '../store/authStore'

// Admin pages are for admins only. Wait for loading, so a refresh never flashes a redirect.
// The API checks admin rights again on every request; this only keeps the screens out of sight.
const AdminRoute = ({ children }) => {
    const user = useAuthStore((s) => s.user)
    const isAdmin = useAuthStore((s) => s.isAdmin)
    const loading = useAuthStore((s) => s.loading)
    const location = useLocation()

    if (loading) {
        return <div className="text-center"><Spinner aria-label="Loading" /></div>
    }
    if (!user) {
        return <Navigate to="/login" state={{ from: location }} replace />
    }
    if (!isAdmin) {
        return <Navigate to="/" replace />
    }
    return children
}

export default AdminRoute