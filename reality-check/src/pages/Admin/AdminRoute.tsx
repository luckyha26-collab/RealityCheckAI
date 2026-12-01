import { Navigate, Outlet } from "react-router-dom";

// Adjust this path if AuthContext.tsx is somewhere else.
// From src/pages/Admin/AdminRoute.tsx, "../../AuthContext" means src/AuthContext.tsx
import { useAuth } from "../Login/AuthContext";

/**
 * Wrap admin pages with this route.
 * - not logged in  -> /login
 * - not an admin   -> /dashboard
 * - admin          -> the page
 */
const AdminRoute = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="p-6 text-[#94A3B8]">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!user.is_admin) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
};

export default AdminRoute;