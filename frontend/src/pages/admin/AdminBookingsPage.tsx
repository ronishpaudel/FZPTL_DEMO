import { useCallback, useEffect, useState } from "react";
import { CalendarCheck, Eye } from "lucide-react";
import {
  Alert,
  Button,
  Card,
  CardContent,
  EmptyState,
  Input,
  Modal,
  Pagination,
  Select,
  StatusBadge,
  TableSkeleton,
  Textarea,
} from "@/components/ui";
import { ApiClientError } from "@/lib/api";
import { bookingsApi } from "@/lib/bookingsApi";
import { formatCurrency, formatDateTime } from "@/lib/formatters";
import {
  ALLOWED_BOOKING_TRANSITIONS,
  type Booking,
  type BookingStatus,
  type PaginatedResponse,
} from "@/types";

const actionLabels: Record<BookingStatus, { label: string; variant: "primary" | "secondary" | "danger" | "outline" }> = {
  PENDING: { label: "Pending", variant: "outline" },
  CONFIRMED: { label: "Confirm", variant: "primary" },
  IN_PROGRESS: { label: "Start Work", variant: "secondary" },
  COMPLETED: { label: "Complete", variant: "primary" },
  CANCELLED: { label: "Cancel", variant: "danger" },
};

export function AdminBookingsPage() {
  const [statusFilter, setStatusFilter] = useState<BookingStatus | "">("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortOption, setSortOption] = useState("created_at:desc");
  const [page, setPage] = useState(1);

  const [data, setData] = useState<PaginatedResponse<Booking> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);
  const [detailBooking, setDetailBooking] = useState<Booking | null>(null);

  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelError, setCancelError] = useState<string | null>(null);

  const fetchBookings = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    const [sortBy, sortOrder] = sortOption.split(":") as ["created_at" | "scheduled_at", "asc" | "desc"];

    const fromIso = dateFrom ? new Date(`${dateFrom}T00:00:00.000Z`).toISOString() : undefined;
    const toIso = dateTo ? new Date(`${dateTo}T23:59:59.999Z`).toISOString() : undefined;

    try {
      const response = await bookingsApi.listAllAdmin({
        page,
        page_size: 10,
        status: statusFilter || undefined,
        date_from: fromIso,
        date_to: toIso,
        sort_by: sortBy,
        sort_order: sortOrder,
      });
      setData(response);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to load customer bookings.");
    } finally {
      setIsLoading(false);
    }
  }, [page, statusFilter, dateFrom, dateTo, sortOption]);

  useEffect(() => {
    void fetchBookings();
  }, [fetchBookings]);

  const handleTransition = async (booking: Booking, nextStatus: BookingStatus) => {
    if (nextStatus === "CANCELLED") {
      setCancelTarget(booking);
      setCancelReason("");
      setCancelError(null);
      return;
    }

    setBusyBookingId(booking.id);
    setError(null);
    setFeedback(null);
    try {
      await bookingsApi.updateStatusAdmin(booking.id, { status: nextStatus });
      setFeedback(`Booking status updated to ${nextStatus}.`);
      await fetchBookings();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to update booking status.");
    } finally {
      setBusyBookingId(null);
    }
  };

  const handleConfirmAdminCancel = async () => {
    if (!cancelTarget) return;
    setCancelError(null);
    setBusyBookingId(cancelTarget.id);
    try {
      await bookingsApi.updateStatusAdmin(cancelTarget.id, {
        status: "CANCELLED",
        cancellation_reason: cancelReason.trim() || undefined,
      });
      setCancelTarget(null);
      setCancelReason("");
      setFeedback("Booking has been cancelled.");
      await fetchBookings();
    } catch (err) {
      setCancelError(err instanceof ApiClientError ? err.message : "Failed to cancel booking.");
    } finally {
      setBusyBookingId(null);
    }
  };

  const resetFilters = () => {
    setStatusFilter("");
    setDateFrom("");
    setDateTo("");
    setSortOption("created_at:desc");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Booking Management</h1>
        <p className="mt-1 text-sm text-slate-600">
          Oversee all customer orders, filter by status or date, and advance workflow states safely.
        </p>
      </div>

      {feedback && <Alert variant="success" message={feedback} />}
      {error && <Alert variant="error" message={error} onRetry={() => void fetchBookings()} />}

      <Card>
        <CardContent className="pt-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Select
              label="Status"
              placeholder="All Statuses"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as BookingStatus | "");
                setPage(1);
              }}
              options={[
                { value: "PENDING", label: "Pending" },
                { value: "CONFIRMED", label: "Confirmed" },
                { value: "IN_PROGRESS", label: "In Progress" },
                { value: "COMPLETED", label: "Completed" },
                { value: "CANCELLED", label: "Cancelled" },
              ]}
            />

            <Input
              label="Scheduled From"
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
            />

            <Input
              label="Scheduled To"
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
            />

            <Select
              label="Sort Order"
              value={sortOption}
              onChange={(e) => {
                setSortOption(e.target.value);
                setPage(1);
              }}
              options={[
                { value: "created_at:desc", label: "Newest Orders First" },
                { value: "scheduled_at:asc", label: "Scheduled Date (Earliest)" },
                { value: "scheduled_at:desc", label: "Scheduled Date (Latest)" },
              ]}
            />
          </div>

          {(statusFilter || dateFrom || dateTo) && (
            <div className="flex justify-end">
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                Clear Filters
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={<CalendarCheck className="h-6 w-6" />}
          title="No bookings match the current filters"
          description="Try clearing the status or date filters to view all customer bookings."
          action={
            statusFilter || dateFrom || dateTo ? (
              <Button variant="outline" onClick={resetFilters}>
                Reset Filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Service</th>
                  <th className="px-5 py-3.5">Scheduled For</th>
                  <th className="px-5 py-3.5">Total</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Workflow Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((booking) => {
                  const nextStatuses = ALLOWED_BOOKING_TRANSITIONS[booking.status];
                  const isBusy = busyBookingId === booking.id;

                  return (
                    <tr key={booking.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">
                          {booking.customer?.full_name ?? "Customer"}
                        </p>
                        <p className="text-xs text-slate-500">{booking.customer?.email}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-900">
                          {booking.service?.name ?? "Service"}
                        </p>
                        <p className="text-xs text-slate-500">{booking.service?.category}</p>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap text-slate-700">
                        {formatDateTime(booking.scheduled_at)}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap font-semibold text-slate-900">
                        {formatCurrency(booking.total_price)}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <StatusBadge status={booking.status} />
                      </td>
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setDetailBooking(booking)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Details
                          </Button>
                          {nextStatuses.map((target) => {
                            const cfg = actionLabels[target];
                            return (
                              <Button
                                key={target}
                                variant={cfg.variant}
                                size="sm"
                                isLoading={isBusy}
                                disabled={isBusy}
                                onClick={() => void handleTransition(booking, target)}
                              >
                                {cfg.label}
                              </Button>
                            );
                          })}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            page={data.page}
            totalPages={data.total_pages}
            total={data.total}
            onPageChange={setPage}
          />
        </div>
      )}

      <Modal
        isOpen={Boolean(detailBooking)}
        onClose={() => setDetailBooking(null)}
        title="Booking Order Details"
        description={detailBooking ? `Booking ID: ${detailBooking.id}` : undefined}
        footer={
          <Button variant="outline" onClick={() => setDetailBooking(null)}>
            Close
          </Button>
        }
      >
        {detailBooking && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Status</span>
              <StatusBadge status={detailBooking.status} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Customer</span>
              <span className="font-medium text-slate-900">
                {detailBooking.customer?.full_name} ({detailBooking.customer?.email})
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Service</span>
              <span className="font-semibold text-slate-900">
                {detailBooking.service?.name ?? detailBooking.service_id}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Scheduled For</span>
              <span className="font-medium text-slate-900">
                {formatDateTime(detailBooking.scheduled_at)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Locked Price</span>
              <span className="font-bold text-slate-900">
                {formatCurrency(detailBooking.total_price)}
              </span>
            </div>
            <div className="border-t border-slate-100 pt-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Notes</p>
              <p className="mt-1 text-slate-700 whitespace-pre-line">
                {detailBooking.notes || "No notes provided."}
              </p>
            </div>
            {detailBooking.cancellation_reason && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 p-3">
                <p className="text-xs font-semibold text-rose-800">Cancellation Reason</p>
                <p className="mt-1 text-rose-700">{detailBooking.cancellation_reason}</p>
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => !busyBookingId && setCancelTarget(null)}
        title="Admin Cancel Booking"
        description={
          cancelTarget
            ? `Cancel booking for ${cancelTarget.customer?.full_name ?? "customer"} (${cancelTarget.service?.name ?? "service"})?`
            : undefined
        }
        footer={
          <>
            <Button
              variant="outline"
              disabled={Boolean(busyBookingId)}
              onClick={() => setCancelTarget(null)}
            >
              Back
            </Button>
            <Button
              variant="danger"
              isLoading={Boolean(busyBookingId)}
              onClick={handleConfirmAdminCancel}
            >
              Confirm Cancellation
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {cancelError && <Alert variant="error" message={cancelError} />}
          <Textarea
            label="Cancellation Reason (optional)"
            placeholder="Reason communicated to the customer..."
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            maxLength={500}
          />
        </div>
      </Modal>
    </div>
  );
}
