import { useCallback, useEffect, useState } from "react";
import {
  Briefcase,
  CalendarCheck,
  CalendarPlus,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Wrench,
  X,
} from "lucide-react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { BrandMark } from "@/components/layout/BrandMark";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { Button, RoleBadge } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { bookingsApi } from "@/lib/bookingsApi";

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
}

const customerNav: NavItem[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/services", label: "Services", icon: Briefcase },
  { to: "/bookings", label: "My Bookings", icon: CalendarCheck, end: true },
  { to: "/bookings/new", label: "New Booking", icon: CalendarPlus },
];

const adminNav: NavItem[] = [
  { to: "/admin", label: "Admin Overview", icon: ShieldCheck, end: true },
  { to: "/admin/services", label: "Manage Services", icon: Wrench },
  { to: "/admin/bookings", label: "Manage Bookings", icon: CalendarCheck },
  { to: "/services", label: "Service Catalog", icon: Briefcase },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  const isAdmin = user?.role === "ADMIN";
  const navItems = isAdmin ? adminNav : customerNav;
  const homePath = isAdmin ? "/admin" : "/dashboard";

  const refreshPendingCount = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const stats = await bookingsApi.adminStats();
      setPendingCount(stats.pending_bookings);
    } catch {
      // Keep previous badge count on transient errors
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin) {
      setPendingCount(0);
      return;
    }

    void refreshPendingCount();

    const handleRefreshEvent = () => void refreshPendingCount();
    const handleFocus = () => void refreshPendingCount();
    window.addEventListener("fzptl:admin-bookings-updated", handleRefreshEvent);
    window.addEventListener("focus", handleFocus);
    const timer = window.setInterval(() => {
      void refreshPendingCount();
    }, 15000);

    return () => {
      window.removeEventListener("fzptl:admin-bookings-updated", handleRefreshEvent);
      window.removeEventListener("focus", handleFocus);
      window.clearInterval(timer);
    };
  }, [isAdmin, location.pathname, refreshPendingCount]);

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const pendingBadgeLabel = pendingCount > 9 ? "9+" : String(pendingCount);

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav className="space-y-1" aria-label="Main navigation">
      {navItems.map((item) => {
        const Icon = item.icon;
        const showPendingBadge = isAdmin && item.to === "/admin/bookings" && pendingCount > 0;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-[15px] font-medium transition-colors ${
                isActive
                  ? "bg-[#F0FDFA] text-[#0F766E] ring-1 ring-inset ring-[#0F766E]/15"
                  : "text-[#57564F] hover:bg-[#F7F6F2] hover:text-[#141413]"
              }`
            }
          >
            <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
            <span className="flex-1 truncate">{item.label}</span>
            {showPendingBadge && (
              <span
                className="ml-auto inline-flex min-w-5 h-5 items-center justify-center rounded-full bg-red-600 px-1.5 text-[11px] font-semibold leading-none text-white"
                aria-label={`${pendingCount} pending bookings`}
              >
                {pendingBadgeLabel}
              </span>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-[#141413] flex flex-col md:flex-row">
      <aside className="hidden md:flex md:w-64 md:shrink-0 md:flex-col md:justify-between border-r border-[#E4E2DC] bg-white sticky top-0 h-screen">
        <div className="flex flex-col min-h-0 flex-1">
          <div className="flex h-16 items-center justify-between border-b border-[#E4E2DC] px-5">
            <Link to={homePath} className="focus-visible:outline-none">
              <BrandMark />
            </Link>
            {user && <RoleBadge role={user.role} />}
          </div>

          <div className="flex-1 overflow-y-auto px-3.5 py-5 space-y-6">
            <div>
              <p className="px-3.5 mb-2.5 font-mono-code text-xs font-medium uppercase tracking-wider text-[#8A8880]">
                {isAdmin ? "Admin" : "Workspace"}
              </p>
              {renderNavLinks()}
            </div>
          </div>
        </div>

        <div className="border-t border-[#E4E2DC] p-4 space-y-3 bg-[#FAF9F5]/60">
          {user && (
            <div className="px-1">
              <p className="text-sm font-semibold text-[#141413] truncate">{user.full_name}</p>
              <p className="text-xs text-[#57564F] truncate mt-0.5">{user.email}</p>
            </div>
          )}
          <Button
            variant="outline"
            size="md"
            onClick={handleLogout}
            className="w-full justify-center text-rose-700 border-rose-200 hover:bg-rose-50 hover:text-rose-800"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign Out
          </Button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b border-[#E4E2DC] bg-white/95 backdrop-blur-xs">
          <div className="flex h-16 items-center justify-between gap-4 px-5 sm:px-8">
            <div className="flex items-center gap-3">
              <Link to={homePath} className="md:hidden">
                <BrandMark />
              </Link>
              {user && (
                <p className="hidden md:block text-lg font-bold tracking-tight text-[#141413]">
                  Hi, {user.full_name}
                </p>
              )}
            </div>

            <div className="flex items-center gap-3">
              <Link to="/services" className="hidden sm:inline-block">
                <Button variant="outline" size="md">
                  <Briefcase className="h-4 w-4" aria-hidden="true" />
                  {isAdmin ? "Service Catalog" : "Browse Services"}
                </Button>
              </Link>

              <Link to={isAdmin ? "/admin/bookings" : "/bookings/new"} className="hidden sm:inline-block">
                <Button variant="secondary" size="md">
                  {isAdmin ? "Manage Bookings" : "New Booking"}
                </Button>
              </Link>

              <button
                type="button"
                onClick={() => setMobileOpen((prev) => !prev)}
                className="md:hidden rounded-lg p-2 text-[#57564F] hover:bg-[#F3F1EC]"
                aria-label="Toggle navigation menu"
                aria-expanded={mobileOpen}
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {mobileOpen && (
            <div className="md:hidden border-t border-[#E4E2DC] bg-white px-5 py-4 space-y-3">
              {user && (
                <div className="flex items-center justify-between rounded-lg bg-[#F7F6F2] px-3.5 py-2.5">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#141413] truncate">{user.full_name}</p>
                    <p className="text-xs text-[#57564F] truncate">{user.email}</p>
                  </div>
                  <RoleBadge role={user.role} />
                </div>
              )}

              {renderNavLinks(() => setMobileOpen(false))}

              <div className="pt-2 border-t border-[#E4E2DC]">
                <Button
                  variant="outline"
                  size="md"
                  className="w-full text-rose-700 border-rose-200 hover:bg-rose-50"
                  onClick={handleLogout}
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign Out
                </Button>
              </div>
            </div>
          )}
        </header>

        <main className="flex-1 w-full px-5 sm:px-8 py-6 sm:py-7">
          <Outlet />
        </main>

        <SiteFooter fullWidth />
      </div>
    </div>
  );
}
