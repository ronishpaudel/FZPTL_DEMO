import { Loader2 } from "lucide-react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import type { UserRole } from "@/types";

function FullPageLoader() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F7F6F2] gap-3 text-[#57564F]">
      <Loader2 className="h-7 w-7 animate-spin text-[#0F766E]" />
      <p className="text-sm font-medium">Checking session...</p>
    </div>
  );
}

export function ProtectedRoute({ allowedRoles }: { allowedRoles?: UserRole[] }) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <FullPageLoader />;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const fallbackPath = user.role === "ADMIN" ? "/admin" : "/dashboard";
    return <Navigate to={fallbackPath} replace />;
  }

  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <FullPageLoader />;
  }

  if (isAuthenticated && user) {
    return <Navigate to={user.role === "ADMIN" ? "/admin" : "/dashboard"} replace />;
  }

  return <Outlet />;
}
