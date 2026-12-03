import { ChevronRight } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { BrandMark } from "@/components/layout/BrandMark";
import { useAuth } from "@/hooks/useAuth";

export function SiteHeader() {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const isLanding = location.pathname === "/";
  const dashboardPath = user?.role === "ADMIN" ? "/admin" : "/dashboard";

  return (
    <header className="sticky top-0 z-30 border-b border-[#E4E2DC] bg-[#F7F6F2]/95 backdrop-blur-xs">
      <div className="mx-auto flex h-14 max-w-6xl items-stretch justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-stretch divide-x divide-[#E4E2DC] border-l border-[#E4E2DC]">
          <Link
            to="/"
            className="flex items-center px-4 sm:px-5 hover:bg-white/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F766E]"
            aria-label="FZPTL home"
          >
            <BrandMark />
          </Link>

          {isLanding && (
            <nav
              className="hidden md:flex items-stretch divide-x divide-[#E4E2DC] border-r border-[#E4E2DC] text-xs font-medium text-[#57564F]"
              aria-label="Page sections"
            >
              <a
                href="#lifecycle"
                className="flex items-center px-4 hover:bg-white/70 hover:text-[#141413] transition-colors"
              >
                Status rules
              </a>
              <a
                href="#services-preview"
                className="flex items-center px-4 hover:bg-white/70 hover:text-[#141413] transition-colors"
              >
                Services
              </a>
              <a
                href="#what-it-does"
                className="flex items-center px-4 hover:bg-white/70 hover:text-[#141413] transition-colors"
              >
                Roles
              </a>
              <a
                href="#how-it-works"
                className="flex items-center px-4 hover:bg-white/70 hover:text-[#141413] transition-colors"
              >
                Workflow
              </a>
            </nav>
          )}
        </div>

        <div className="flex items-stretch divide-x divide-[#E4E2DC] border-l border-r border-[#E4E2DC] text-xs font-medium">
          {isAuthenticated && user ? (
            <>
              <Link
                to="/services"
                className="hidden sm:flex items-center px-4 text-[#57564F] hover:bg-white/70 hover:text-[#141413] transition-colors"
              >
                Services
              </Link>
              <Link
                to={dashboardPath}
                className="flex items-center gap-1.5 bg-[#141413] px-4 sm:px-5 text-[#F7F6F2] hover:bg-[#2A2A28] transition-colors"
              >
                Open Dashboard
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </>
          ) : (
            <>
              {location.pathname !== "/login" && (
                <Link
                  to="/login"
                  className="flex items-center px-4 text-[#57564F] hover:bg-white/70 hover:text-[#141413] transition-colors"
                >
                  Sign in
                </Link>
              )}
              {location.pathname !== "/register" && (
                <Link
                  to="/register"
                  className="flex items-center gap-1.5 bg-[#141413] px-4 sm:px-5 text-[#F7F6F2] hover:bg-[#2A2A28] transition-colors"
                >
                  Create account
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
            </>
          )}
        </div>
      </div>
    </header>
  );
}
