import { useEffect } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import Loader from "../components/loader";
import { useAuth } from "../context/AuthContext";

export default function AdminRoute({ children }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const location = useLocation();

  useEffect(() => {
    if (loading) {
      return;
    }

    if (!isAuthenticated) {
      toast.error("Please log in to continue", { id: "auth-required" });
    } else if (!isAdmin) {
      toast.error("Admin access only", { id: "admin-only" });
    }
  }, [loading, isAuthenticated, isAdmin]);

  if (loading) {
    return <Loader />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  return children || <Outlet />;
}
