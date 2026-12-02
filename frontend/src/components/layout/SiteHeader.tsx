import { Link, useLocation } from "react-router-dom";
import { BrandMark } from "@/components/layout/BrandMark";
import { Button } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";

export function SiteHeader() {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const isLanding = location.pathname === "/";
  const dashboardPath = user?.role === "ADMIN" ? "/admin" : "/dashboard";

  return (
    <header className="sticky top-0 z-30 border-b border-[#E4E2DC] bg-[#F7F6F2]/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link to="/" className="focus-visible:outline-none">
            <BrandMark showSubtitle />
          </Link>

          {isLanding && (
            <nav className="hidden md:flex items-center gap-6 text-sm text-[#57564F]" aria-label="Page sections">
              <a href="#what-it-does" className="hover:text-[#141413] transition-colors">
                What it does
              </a>
              <a href="#how-it-works" className="hover:text-[#141413] transition-colors">
                How it works
              </a>
            </nav>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          {isAuthenticated && user ? (
            <>
              <Link to="/services" className="hidden sm:inline-block">
                <Button variant="ghost" size="sm">
                  Services
                </Button>
              </Link>
              <Link to={dashboardPath}>
                <Button size="sm">Open Dashboard</Button>
              </Link>
            </>
          ) : (
            <>
              {location.pathname !== "/login" && (
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Sign in
                  </Button>
                </Link>
              )}
              {location.pathname !== "/register" && (
                <Link to="/register">
                  <Button size="sm">Create account</Button>
                </Link>
              )}
            </>
          )}
        </div>
      </div>
    </header>
  );
}
