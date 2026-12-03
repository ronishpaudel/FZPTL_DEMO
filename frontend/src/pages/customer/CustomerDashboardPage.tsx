import { useCallback, useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, Briefcase, CheckCircle2, Clock } from "lucide-react";
import { Link } from "react-router-dom";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Skeleton,
  StatusBadge,
} from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { ApiClientError } from "@/lib/api";
import { bookingsApi } from "@/lib/bookingsApi";
import { formatCurrency, formatDateTime } from "@/lib/formatters";
import type { Booking, CustomerBookingStats } from "@/types";

export function CustomerDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<CustomerBookingStats | null>(null);
  const [recentBookings, setRecentBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [statsRes, bookingsRes] = await Promise.all([
        bookingsApi.myStats(),
        bookingsApi.listMine({ page: 1, page_size: 5, sort_by: "created_at", sort_order: "desc" }),
      ]);
      setStats(statsRes);
      setRecentBookings(bookingsRes.items);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Failed to load dashboard summary.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#141413]">
          Welcome back, {user?.full_name}
        </h1>
        <p className="mt-1 text-sm sm:text-[15px] text-[#57564F]">
          Manage your service appointments and track order progress.
        </p>
      </div>

      {error && <Alert variant="error" message={error} onRetry={() => void loadDashboard()} />}

      {isLoading ? (
        <div
          className="overflow-hidden rounded-2xl bg-[#141413] border border-[#141413]"
          aria-busy="true"
          aria-label="Loading booking summary"
        >
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-5 p-6 sm:p-7">
            <div className="space-y-2.5">
              <Skeleton className="h-4 w-32 bg-white/10" />
              <Skeleton className="h-10 w-24 bg-white/15" />
              <Skeleton className="h-4 w-56 bg-white/10" />
            </div>
            <Skeleton className="h-10 w-40 rounded-full bg-white/15" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/10 border-t border-white/10 bg-white/[0.02]">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-start gap-3.5 px-6 py-5">
                <Skeleton className="mt-1 h-5 w-5 rounded-md bg-white/15 shrink-0" />
                <div className="space-y-2">
                  <Skeleton className="h-6 w-12 bg-white/15" />
                  <Skeleton className="h-3.5 w-20 bg-white/10" />
                  <Skeleton className="h-3 w-28 bg-white/10" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : stats ? (
        <section
          aria-label="Booking summary"
          className="overflow-hidden rounded-2xl bg-[#141413] text-[#F7F6F2] border border-[#141413]"
        >
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-5 p-6 sm:p-7">
            <div className="space-y-1.5">
              <p className="text-sm font-medium text-[#B5B2A8]">Total Bookings</p>
              <p className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
                {stats.total}
              </p>
              <p className="text-sm text-[#B5B2A8]">
                Your scheduled, active, and completed service orders
              </p>
            </div>

            <Link
              to="/bookings/new"
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#141413] hover:bg-[#F3F1EC] transition-colors self-start"
            >
              Book a Service
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/10 border-t border-white/10 bg-white/[0.02]">
            <div className="flex items-start gap-3.5 px-6 py-5">
              <Clock className="mt-1 h-5 w-5 shrink-0 text-[#5EEAD4]" aria-hidden="true" />
              <div>
                <p className="text-2xl font-bold text-white leading-none">{stats.pending}</p>
                <p className="mt-1.5 text-sm font-medium text-[#E4E2DC]">Pending</p>
                <p className="text-xs text-[#9E9B92]">Awaiting confirmation</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 px-6 py-5">
              <Briefcase className="mt-1 h-5 w-5 shrink-0 text-[#5EEAD4]" aria-hidden="true" />
              <div>
                <p className="text-2xl font-bold text-white leading-none">
                  {stats.confirmed + stats.in_progress}
                </p>
                <p className="mt-1.5 text-sm font-medium text-[#E4E2DC]">Active</p>
                <p className="text-xs text-[#9E9B92]">Confirmed or in progress</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 px-6 py-5">
              <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-[#5EEAD4]" aria-hidden="true" />
              <div>
                <p className="text-2xl font-bold text-white leading-none">{stats.completed}</p>
                <p className="mt-1.5 text-sm font-medium text-[#E4E2DC]">Completed</p>
                <p className="text-xs text-[#9E9B92]">Finished orders</p>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent Bookings</CardTitle>
          <Link
            to="/bookings"
            className="inline-flex items-center gap-1 text-sm font-medium text-[#0F766E] hover:text-[#115E59]"
          >
            View all
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="divide-y divide-[#F0EFEA]" aria-busy="true">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4"
                >
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3.5 w-40" />
                  </div>
                  <div className="flex items-center gap-4">
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="h-5 w-20 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : recentBookings.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No bookings yet"
                description="Browse available services and schedule your first appointment."
                action={
                  <Link to="/services">
                    <Button>Explore Services</Button>
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="divide-y divide-[#F0EFEA]">
              {recentBookings.map((booking) => (
                <div
                  key={booking.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 hover:bg-[#FAF9F5]"
                >
                  <div>
                    <p className="text-[15px] font-semibold text-[#141413]">
                      {booking.service?.name ?? "Service Booking"}
                    </p>
                    <p className="mt-0.5 text-sm text-[#57564F]">
                      Scheduled: {formatDateTime(booking.scheduled_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-[15px] font-semibold text-[#141413]">
                      {formatCurrency(booking.total_price)}
                    </span>
                    <StatusBadge status={booking.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
