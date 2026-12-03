import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";

export function SiteFooter({ fullWidth = false }: { fullWidth?: boolean }) {
  const { isAuthenticated, user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const homePath = isAuthenticated ? (isAdmin ? "/admin" : "/dashboard") : "/";

  return (
    <footer className="border-t border-[#E4E2DC] bg-white">
      <div
        className={`flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between text-xs text-[#57564F] ${
          fullWidth ? "w-full px-5 sm:px-8" : "mx-auto max-w-6xl px-4 sm:px-6 lg:px-8"
        }`}
      >
        <div className="flex items-center gap-2">
          <Link to={homePath} className="font-bold tracking-[0.12em] text-[#141413] uppercase">
            FZPTL
          </Link>
          <span className="text-[#D8D5CD]">·</span>
          <span className="text-[#8A8880]">Fourteen Zones Technology PL</span>
        </div>

        <div className="flex flex-wrap items-center gap-5 font-medium">
          <Link to="/" className="hover:text-[#141413] transition-colors">
            Overview
          </Link>
          {isAuthenticated ? (
            <>
              <Link to="/services" className="hover:text-[#141413] transition-colors">
                Services
              </Link>
              <Link
                to={isAdmin ? "/admin/bookings" : "/bookings"}
                className="hover:text-[#141413] transition-colors"
              >
                {isAdmin ? "Manage Bookings" : "My Bookings"}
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
        </div>
      </div>
    </footer>
  );
}
