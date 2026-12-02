import { Link } from "react-router-dom";
import { BrandMark } from "@/components/layout/BrandMark";
import { useAuth } from "@/hooks/useAuth";

export function SiteFooter() {
  const { isAuthenticated, user } = useAuth();
  const homePath = isAuthenticated ? (user?.role === "ADMIN" ? "/admin" : "/dashboard") : "/";

  return (
    <footer className="border-t border-[#E4E2DC] bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="space-y-2">
          <Link to={homePath} className="inline-block">
            <BrandMark />
          </Link>
          <p className="max-w-md text-xs leading-relaxed text-[#57564F]">
            Service Booking &amp; Order Management System for browsing services, locking non-overlapping time slots, and tracking order statuses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[#57564F]">
          <Link to="/" className="hover:text-[#141413] transition-colors">
            Overview
          </Link>
          {isAuthenticated ? (
            <>
              <Link to="/services" className="hover:text-[#141413] transition-colors">
                Services
              </Link>
              <Link to="/bookings" className="hover:text-[#141413] transition-colors">
                My Bookings
              </Link>
            </>
          ) : (
            <>
              <Link to="/login" className="hover:text-[#141413] transition-colors">
                Sign in
              </Link>
              <Link to="/register" className="hover:text-[#141413] transition-colors">
                Register
              </Link>
            </>
          )}
          <span className="text-[#8A8880]">Fourteen Zones Technology PL</span>
        </div>
      </div>
    </footer>
  );
}
