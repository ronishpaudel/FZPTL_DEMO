import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Skeleton } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import type { UserRole } from "@/types";

function WorkspaceSkeleton() {
  return (
    <div
      className="min-h-screen bg-[#F7F6F2] flex flex-col md:flex-row"
      aria-busy="true"
      aria-label="Loading workspace"
    >
      <aside className="hidden md:flex md:w-64 md:shrink-0 md:flex-col md:justify-between border-r border-[#E4E2DC] bg-white h-screen">
        <div>
          <div className="flex h-16 items-center justify-between border-b border-[#E4E2DC] px-5">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
          <div className="px-3.5 py-5 space-y-3">
            <Skeleton className="h-3 w-20 mx-3.5" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
        </div>
        <div className="border-t border-[#E4E2DC] p-4 space-y-3 bg-[#FAF9F5]/60">
          <div className="space-y-1.5 px-1">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-40" />
          </div>
          <Skeleton className="h-9 w-full rounded-lg" />
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="border-b border-[#E4E2DC] bg-white">
          <div className="flex h-16 items-center justify-between px-5 sm:px-8">
            <Skeleton className="h-5 w-44" />
            <div className="flex items-center gap-3">
              <Skeleton className="hidden sm:block h-9 w-32 rounded-lg" />
              <Skeleton className="hidden sm:block h-9 w-32 rounded-lg" />
            </div>
          </div>
        </header>

        <main className="flex-1 w-full px-5 sm:px-8 py-6 sm:py-7 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-2">
              <Skeleton className="h-7 w-48" />
              <Skeleton className="h-4 w-72" />
            </div>
            <div className="flex gap-2.5">
              <Skeleton className="h-9 w-32 rounded-lg" />
              <Skeleton className="h-9 w-32 rounded-lg" />
            </div>
          </div>

          <div className="rounded-2xl bg-[#141413] p-6 sm:p-7 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2.5">
                <Skeleton className="h-4 w-32 bg-white/10" />
                <Skeleton className="h-10 w-44 bg-white/15" />
                <Skeleton className="h-4 w-60 bg-white/10" />
              </div>
              <Skeleton className="h-10 w-36 rounded-full bg-white/15" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-white/10 pt-5">
              <Skeleton className="h-14 w-full bg-white/10" />
              <Skeleton className="h-14 w-full bg-white/10" />
              <Skeleton className="h-14 w-full bg-white/10" />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl border border-[#E4E2DC] bg-white p-6 space-y-4">
              <Skeleton className="h-5 w-36" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
            <div className="rounded-xl border border-[#E4E2DC] bg-white p-6 space-y-4">
              <Skeleton className="h-5 w-36" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

function AuthPageSkeleton() {
  return (
    <div
      className="min-h-screen flex flex-col bg-[#F7F6F2]"
      aria-busy="true"
      aria-label="Loading page"
    >
      <div className="h-14 border-b border-[#E4E2DC] bg-[#F7F6F2]" />
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md space-y-6">
          <div className="space-y-2">
            <Skeleton className="h-8 w-36" />
            <Skeleton className="h-4 w-64" />
          </div>
          <div className="rounded-xl border border-[#E4E2DC] bg-white p-6 space-y-4">
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProtectedRoute({ allowedRoles }: { allowedRoles?: UserRole[] }) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <WorkspaceSkeleton />;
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
    return <AuthPageSkeleton />;
  }

  if (isAuthenticated && user) {
    return <Navigate to={user.role === "ADMIN" ? "/admin" : "/dashboard"} replace />;
  }

  return <Outlet />;
}
