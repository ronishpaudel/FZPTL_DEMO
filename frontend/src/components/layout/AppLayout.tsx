import { useState } from "react";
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
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { BrandMark } from "@/components/layout/BrandMark";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { Button, RoleBadge } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";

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
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = user?.role === "ADMIN" ? adminNav : customerNav;

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-[#141413] flex flex-col">
      <header className="sticky top-0 z-30 border-b border-[#E4E2DC] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            <div className="flex items-center gap-8">
              <Link to={user?.role === "ADMIN" ? "/admin" : "/dashboard"}>
                <BrandMark showSubtitle />
              </Link>

              <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) =>
                        `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                          isActive
                            ? "bg-[#F0FDFA] text-[#0F766E]"
                            : "text-[#57564F] hover:bg-[#F3F1EC] hover:text-[#141413]"
                        }`
                      }
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {item.label}
                    </NavLink>
                  );
                })}
              </nav>
            </div>

            <div className="flex items-center gap-3">
              {user && (
                <div className="hidden sm:flex items-center gap-2.5 rounded-full border border-[#E4E2DC] bg-[#F7F6F2] px-3 py-1">
                  <span className="text-xs font-medium text-[#141413] max-w-40 truncate">
                    {user.full_name}
                  </span>
                  <RoleBadge role={user.role} />
                </div>
              )}

              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                className="hidden md:inline-flex"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </Button>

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
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-[#E4E2DC] bg-white px-4 py-3 space-y-2">
            {user && (
              <div className="flex items-center justify-between rounded-lg bg-[#F7F6F2] px-3 py-2 mb-2">
                <div>
                  <p className="text-sm font-medium text-[#141413]">{user.full_name}</p>
                  <p className="text-xs text-[#57564F]">{user.email}</p>
                </div>
                <RoleBadge role={user.role} />
              </div>
            )}

            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium ${
                        isActive
                          ? "bg-[#F0FDFA] text-[#0F766E]"
                          : "text-[#57564F] hover:bg-[#F3F1EC] hover:text-[#141413]"
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>

            <div className="pt-2 border-t border-[#E4E2DC]">
              <Button variant="outline" size="sm" className="w-full" onClick={handleLogout}>
                <LogOut className="h-4 w-4" />
                Sign Out
              </Button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>

      <SiteFooter />
    </div>
  );
}
