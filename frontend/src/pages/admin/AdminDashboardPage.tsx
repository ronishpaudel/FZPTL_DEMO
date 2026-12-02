import { useCallback, useEffect, useState } from "react";
import { ArrowRight, CalendarCheck, DollarSign, Users, Wrench } from "lucide-react";
import { Link } from "react-router-dom";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Pagination,
  RoleBadge,
  Select,
  Skeleton,
  StatusBadge,
} from "@/components/ui";
import { ApiClientError } from "@/lib/api";
import { bookingsApi } from "@/lib/bookingsApi";
import { formatCurrency, formatDateTime } from "@/lib/formatters";
import { usersApi } from "@/lib/usersApi";
import type { AdminOverviewStats, Booking, PaginatedResponse, User, UserRole } from "@/types";

export function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminOverviewStats | null>(null);
  const [recentBookings, setRecentBookings] = useState<Booking[]>([]);
  const [isLoadingOverview, setIsLoadingOverview] = useState(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);

  const [userSearch, setUserSearch] = useState("");
  const [debouncedUserSearch, setDebouncedUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<UserRole | "">("");
  const [usersPage, setUsersPage] = useState(1);
  const [usersData, setUsersData] = useState<PaginatedResponse<User> | null>(null);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [usersError, setUsersError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedUserSearch(userSearch.trim());
      setUsersPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [userSearch]);

  const loadOverview = useCallback(async () => {
    setIsLoadingOverview(true);
    setOverviewError(null);
    try {
      const [statsRes, bookingsRes] = await Promise.all([
        bookingsApi.adminStats(),
        bookingsApi.listAllAdmin({ page: 1, page_size: 5, sort_by: "created_at", sort_order: "desc" }),
      ]);
      setStats(statsRes);
      setRecentBookings(bookingsRes.items);
    } catch (err) {
      setOverviewError(
        err instanceof ApiClientError ? err.message : "Failed to load admin overview.",
      );
    } finally {
      setIsLoadingOverview(false);
    }
  }, []);

  const loadUsers = useCallback(async () => {
    setIsLoadingUsers(true);
    setUsersError(null);
    try {
      const res = await usersApi.list({
        page: usersPage,
        page_size: 5,
        search: debouncedUserSearch || undefined,
        role: roleFilter || undefined,
      });
      setUsersData(res);
    } catch (err) {
      setUsersError(err instanceof ApiClientError ? err.message : "Failed to load users.");
    } finally {
      setIsLoadingUsers(false);
    }
  }, [usersPage, debouncedUserSearch, roleFilter]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Monitor booking operations, service inventory, and registered accounts.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/admin/services">
            <Button variant="outline">
              <Wrench className="h-4 w-4" />
              Manage Services
            </Button>
          </Link>
          <Link to="/admin/bookings">
            <Button>
              <CalendarCheck className="h-4 w-4" />
              Manage Bookings
            </Button>
          </Link>
        </div>
      </div>

      {overviewError && (
        <Alert variant="error" message={overviewError} onRetry={() => void loadOverview()} />
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {isLoadingOverview ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-5 space-y-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-8 w-20" />
              </CardContent>
            </Card>
          ))
        ) : stats ? (
          <>
            <Card>
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Total Bookings
                  </p>
                  <p className="mt-2 text-3xl font-bold text-slate-900">{stats.total_bookings}</p>
                  <p className="mt-1 text-xs text-amber-700">
                    {stats.pending_bookings} pending review
                  </p>
                </div>
                <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                  <CalendarCheck className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Active Services
                  </p>
                  <p className="mt-2 text-3xl font-bold text-slate-900">{stats.active_services}</p>
                  <p className="mt-1 text-xs text-slate-500">of {stats.total_services} total</p>
                </div>
                <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                  <Wrench className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Customers
                  </p>
                  <p className="mt-2 text-3xl font-bold text-slate-900">{stats.total_customers}</p>
                  <p className="mt-1 text-xs text-slate-500">Registered accounts</p>
                </div>
                <div className="rounded-xl bg-purple-50 p-3 text-purple-600">
                  <Users className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Completed Revenue
                  </p>
                  <p className="mt-2 text-3xl font-bold text-slate-900">
                    {formatCurrency(stats.completed_revenue)}
                  </p>
                  <p className="mt-1 text-xs text-emerald-700">
                    {stats.completed_bookings} completed orders
                  </p>
                </div>
                <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                  <DollarSign className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>
          </>
        ) : null}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Latest Bookings</CardTitle>
            <Link
              to="/admin/bookings"
              className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-500"
            >
              Manage all
              <ArrowRight className="h-4 w-4" />
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {isLoadingOverview ? (
              <div className="p-6 space-y-3">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : recentBookings.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No bookings yet"
                  description="Customer booking requests will appear here once submitted."
                />
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentBookings.map((b) => (
                  <div key={b.id} className="flex items-center justify-between gap-3 px-6 py-3.5">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">
                        {b.service?.name ?? "Service"}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {b.customer?.full_name} • {formatDateTime(b.scheduled_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-sm font-semibold text-slate-900">
                        {formatCurrency(b.total_price)}
                      </span>
                      <StatusBadge status={b.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>User Directory</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="sm:col-span-2">
                <Input
                  placeholder="Search users by name or email..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  aria-label="Search users"
                />
              </div>
              <Select
                aria-label="Filter users by role"
                placeholder="All Roles"
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value as UserRole | "");
                  setUsersPage(1);
                }}
                options={[
                  { value: "CUSTOMER", label: "Customer" },
                  { value: "ADMIN", label: "Admin" },
                ]}
              />
            </div>

            {usersError && (
              <Alert variant="error" message={usersError} onRetry={() => void loadUsers()} />
            )}

            {isLoadingUsers ? (
              <div className="space-y-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : !usersData || usersData.items.length === 0 ? (
              <EmptyState
                title="No users found"
                description="No accounts match the current search or role filter."
              />
            ) : (
              <>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                  {usersData.items.map((u) => (
                    <div key={u.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900 truncate">{u.full_name}</p>
                        <p className="text-xs text-slate-500 truncate">{u.email}</p>
                      </div>
                      <RoleBadge role={u.role} />
                    </div>
                  ))}
                </div>
                <Pagination
                  page={usersData.page}
                  totalPages={usersData.total_pages}
                  total={usersData.total}
                  onPageChange={setUsersPage}
                />
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
