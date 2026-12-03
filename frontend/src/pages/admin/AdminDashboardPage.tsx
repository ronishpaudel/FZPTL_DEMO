import { useCallback, useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, CalendarCheck, Users, Wrench } from "lucide-react";
import { Link } from "react-router-dom";
import {
  Alert,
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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#141413]">
          Admin Overview
        </h1>
        <p className="mt-1 text-sm sm:text-[15px] text-[#57564F]">
          Monitor booking operations, service inventory, and registered accounts.
        </p>
      </div>

      {overviewError && (
        <Alert variant="error" message={overviewError} onRetry={() => void loadOverview()} />
      )}

      {isLoadingOverview ? (
        <div
          className="overflow-hidden rounded-2xl bg-[#141413] border border-[#141413]"
          aria-busy="true"
          aria-label="Loading operations summary"
        >
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-5 p-6 sm:p-7">
            <div className="space-y-2.5">
              <Skeleton className="h-4 w-36 bg-white/10" />
              <Skeleton className="h-10 w-48 bg-white/15" />
              <Skeleton className="h-4 w-64 bg-white/10" />
            </div>
            <Skeleton className="h-10 w-40 rounded-full bg-white/15" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/10 border-t border-white/10 bg-white/[0.02]">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-start gap-3.5 px-6 py-5">
                <Skeleton className="mt-1 h-5 w-5 rounded-md bg-white/15 shrink-0" />
                <div className="space-y-2">
                  <Skeleton className="h-6 w-12 bg-white/15" />
                  <Skeleton className="h-3.5 w-24 bg-white/10" />
                  <Skeleton className="h-3 w-28 bg-white/10" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : stats ? (
        <section
          aria-label="Operations summary"
          className="overflow-hidden rounded-2xl bg-[#141413] text-[#F7F6F2] border border-[#141413]"
        >
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-5 p-6 sm:p-7">
            <div className="space-y-1.5">
              <p className="text-sm font-medium text-[#B5B2A8]">Completed Revenue</p>
              <p className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
                {formatCurrency(stats.completed_revenue)}
              </p>
              <p className="text-sm text-[#B5B2A8]">
                {stats.completed_bookings} completed orders at agreed booking prices
              </p>
            </div>

            <Link
              to="/admin/bookings"
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#141413] hover:bg-[#F3F1EC] transition-colors self-start"
            >
              Manage Bookings
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/10 border-t border-white/10 bg-white/[0.02]">
            <div className="flex items-start gap-3.5 px-6 py-5">
              <CalendarCheck className="mt-1 h-5 w-5 shrink-0 text-[#5EEAD4]" aria-hidden="true" />
              <div>
                <p className="text-2xl font-bold text-white leading-none">{stats.total_bookings}</p>
                <p className="mt-1.5 text-sm font-medium text-[#E4E2DC]">Total bookings</p>
                <p className="text-xs text-[#9E9B92]">{stats.pending_bookings} pending review</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 px-6 py-5">
              <Wrench className="mt-1 h-5 w-5 shrink-0 text-[#5EEAD4]" aria-hidden="true" />
              <div>
                <p className="text-2xl font-bold text-white leading-none">{stats.active_services}</p>
                <p className="mt-1.5 text-sm font-medium text-[#E4E2DC]">Active services</p>
                <p className="text-xs text-[#9E9B92]">of {stats.total_services} total</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 px-6 py-5">
              <Users className="mt-1 h-5 w-5 shrink-0 text-[#5EEAD4]" aria-hidden="true" />
              <div>
                <p className="text-2xl font-bold text-white leading-none">{stats.total_customers}</p>
                <p className="mt-1.5 text-sm font-medium text-[#E4E2DC]">Customers</p>
                <p className="text-xs text-[#9E9B92]">Registered accounts</p>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Latest Bookings</CardTitle>
            <Link
              to="/admin/bookings"
              className="inline-flex items-center gap-1 text-sm font-medium text-[#0F766E] hover:text-[#115E59]"
            >
              Manage all
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {isLoadingOverview ? (
              <div className="divide-y divide-[#F0EFEA]" aria-busy="true">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex items-center justify-between gap-3 px-6 py-4">
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-44" />
                      <Skeleton className="h-3.5 w-52" />
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <Skeleton className="h-4 w-16" />
                      <Skeleton className="h-5 w-20 rounded-full" />
                    </div>
                  </div>
                ))}
              </div>
            ) : recentBookings.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No bookings yet"
                  description="Customer booking requests will appear here once submitted."
                />
              </div>
            ) : (
              <div className="divide-y divide-[#F0EFEA]">
                {recentBookings.map((b) => (
                  <div key={b.id} className="flex items-center justify-between gap-3 px-6 py-4">
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold text-[#141413] truncate">
                        {b.service?.name ?? "Service"}
                      </p>
                      <p className="mt-0.5 text-sm text-[#57564F] truncate">
                        {b.customer?.full_name} · {formatDateTime(b.scheduled_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-[15px] font-semibold text-[#141413]">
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
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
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
              <div className="divide-y divide-[#F0EFEA] border border-[#E4E2DC] rounded-xl" aria-busy="true">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex items-center justify-between gap-3 px-4 py-3.5">
                    <div className="space-y-1.5">
                      <Skeleton className="h-4 w-36" />
                      <Skeleton className="h-3.5 w-48" />
                    </div>
                    <Skeleton className="h-5 w-16 rounded-full" />
                  </div>
                ))}
              </div>
            ) : !usersData || usersData.items.length === 0 ? (
              <EmptyState
                title="No users found"
                description="No accounts match the current search or role filter."
              />
            ) : (
              <>
                <div className="divide-y divide-[#F0EFEA] border border-[#E4E2DC] rounded-xl">
                  {usersData.items.map((u) => (
                    <div key={u.id} className="flex items-center justify-between gap-3 px-4 py-3.5">
                      <div className="min-w-0">
                        <p className="text-[15px] font-medium text-[#141413] truncate">
                          {u.full_name}
                        </p>
                        <p className="text-sm text-[#57564F] truncate">{u.email}</p>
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
