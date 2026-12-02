import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Briefcase, CalendarCheck, CalendarPlus, CheckCircle2, Clock } from "lucide-react";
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
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {user?.full_name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage your service appointments and track order progress.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/services">
            <Button variant="outline">
              <Briefcase className="h-4 w-4" />
              Browse Services
            </Button>
          </Link>
          <Link to="/bookings/new">
            <Button>
              <CalendarPlus className="h-4 w-4" />
              Book a Service
            </Button>
          </Link>
        </div>
      </div>

      {error && <Alert variant="error" message={error} onRetry={() => void loadDashboard()} />}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-5 space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-16" />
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
                  <p className="mt-2 text-3xl font-bold text-slate-900">{stats.total}</p>
                </div>
                <div className="rounded-xl bg-slate-100 p-3 text-slate-600">
                  <CalendarCheck className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-amber-700">
                    Pending
                  </p>
                  <p className="mt-2 text-3xl font-bold text-slate-900">{stats.pending}</p>
                </div>
                <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
                  <Clock className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-blue-700">
                    Active (Confirmed / In Progress)
                  </p>
                  <p className="mt-2 text-3xl font-bold text-slate-900">
                    {stats.confirmed + stats.in_progress}
                  </p>
                </div>
                <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                  <Briefcase className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-emerald-700">
                    Completed
                  </p>
                  <p className="mt-2 text-3xl font-bold text-slate-900">{stats.completed}</p>
                </div>
                <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>
          </>
        ) : null}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent Bookings</CardTitle>
          <Link
            to="/bookings"
            className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-500"
          >
            View all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : recentBookings.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No bookings yet"
                description="Explore our services and schedule your first appointment in seconds."
                action={
                  <Link to="/services">
                    <Button>Explore Services</Button>
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentBookings.map((booking) => (
                <div
                  key={booking.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 hover:bg-slate-50/70"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {booking.service?.name ?? "Service Booking"}
                    </p>
                    <p className="text-xs text-slate-500">
                      Scheduled: {formatDateTime(booking.scheduled_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-semibold text-slate-900">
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
