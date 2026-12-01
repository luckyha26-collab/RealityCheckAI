import { Navigate, Outlet } from "react-router-dom";

import { useAuth } from "../../pages/Login/AuthContext";

/**
 * Protects authenticated user routes:
 * - loading -> brief loading state while verifying JWT
 * - unauthenticated -> /login
 * - authenticated -> nested route
 */
const ProtectedRoute = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#08111F] text-[#94A3B8]">
        Loading...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
