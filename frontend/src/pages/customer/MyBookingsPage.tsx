import { useCallback, useEffect, useState } from "react";
import { Calendar, Eye, Plus, XCircle } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import {
  Alert,
  Button,
  Card,
  CardContent,
  EmptyState,
  Modal,
  Pagination,
  Select,
  StatusBadge,
  TableSkeleton,
  Textarea,
} from "@/components/ui";
import { ApiClientError } from "@/lib/api";
import { bookingsApi } from "@/lib/bookingsApi";
import { formatCurrency, formatDateTime, formatDuration } from "@/lib/formatters";
import type { Booking, BookingStatus, PaginatedResponse } from "@/types";

interface LocationState {
  successMessage?: string;
}

export function MyBookingsPage() {
  const location = useLocation();
  const initialFlash = (location.state as LocationState | null)?.successMessage ?? null;

  const [flashSuccess, setFlashSuccess] = useState<string | null>(initialFlash);
  const [statusFilter, setStatusFilter] = useState<BookingStatus | "">("");
  const [sortOption, setSortOption] = useState("created_at:desc");
  const [page, setPage] = useState(1);

  const [data, setData] = useState<PaginatedResponse<Booking> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [detailBooking, setDetailBooking] = useState<Booking | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const fetchBookings = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    const [sortBy, sortOrder] = sortOption.split(":") as ["created_at" | "scheduled_at", "asc" | "desc"];

    try {
      const response = await bookingsApi.listMine({
        page,
        page_size: 10,
        status: statusFilter || undefined,
        sort_by: sortBy,
        sort_order: sortOrder,
      });
      setData(response);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to load your bookings.");
    } finally {
      setIsLoading(false);
    }
  }, [page, statusFilter, sortOption]);

  useEffect(() => {
    void fetchBookings();
  }, [fetchBookings]);

  const canCancel = (status: BookingStatus) => status === "PENDING" || status === "CONFIRMED";

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelError(null);
    setIsCancelling(true);
    try {
      await bookingsApi.cancelMine(cancelTarget.id, {
        cancellation_reason: cancelReason.trim() || undefined,
      });
      setCancelTarget(null);
      setCancelReason("");
      setFlashSuccess("Booking has been cancelled.");
      await fetchBookings();
    } catch (err) {
      setCancelError(err instanceof ApiClientError ? err.message : "Could not cancel booking.");
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#141413]">
            My Bookings
          </h1>
          <p className="mt-1 text-sm sm:text-[15px] text-[#57564F]">
            Track status updates, view details, or cancel upcoming eligible bookings.
          </p>
        </div>
        <Link to="/bookings/new">
          <Button size="md">
            <Plus className="h-4 w-4" />
            New Booking
          </Button>
        </Link>
      </div>

      {flashSuccess && <Alert variant="success" message={flashSuccess} />}

      <Card>
        <CardContent className="pt-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <Select
              label="Filter by Status"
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

            <Select
              label="Sort Order"
              value={sortOption}
              onChange={(e) => {
                setSortOption(e.target.value);
                setPage(1);
              }}
              options={[
                { value: "created_at:desc", label: "Recently Booked" },
                { value: "scheduled_at:asc", label: "Scheduled Date (Earliest)" },
                { value: "scheduled_at:desc", label: "Scheduled Date (Latest)" },
              ]}
            />
          </div>
        </CardContent>
      </Card>

      {error && <Alert variant="error" message={error} onRetry={() => void fetchBookings()} />}

      {isLoading ? (
        <TableSkeleton rows={5} columns={5} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={<Calendar className="h-6 w-6" />}
          title="No bookings found"
          description={
            statusFilter
              ? "No bookings match the selected status filter."
              : "You haven't scheduled any services yet. Browse the catalog to make your first booking."
          }
          action={
            statusFilter ? (
              <Button variant="outline" onClick={() => setStatusFilter("")}>
                Clear Filter
              </Button>
            ) : (
              <Link to="/services">
                <Button>Browse Services</Button>
              </Link>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-xl border border-[#E4E2DC] bg-white">
            <table className="min-w-full divide-y divide-[#E4E2DC] text-sm">
              <thead className="bg-[#FAF9F5] text-left text-xs font-semibold uppercase tracking-wider text-[#57564F]">
                <tr>
                  <th className="px-5 py-3.5">Service</th>
                  <th className="px-5 py-3.5">Scheduled For</th>
                  <th className="px-5 py-3.5">Price</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EFEA]">
                {data.items.map((booking) => (
                  <tr key={booking.id} className="hover:bg-[#FAF9F5]/80 transition-colors">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#141413]">
                        {booking.service?.name ?? "Service"}
                      </p>
                      <p className="text-xs text-[#57564F]">
                        {booking.service?.category}
                        {booking.service ? ` • ${formatDuration(booking.service.duration_minutes)}` : ""}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-[#57564F] whitespace-nowrap">
                      {formatDateTime(booking.scheduled_at)}
                    </td>
                    <td className="px-5 py-4 font-semibold text-[#141413] whitespace-nowrap">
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
                        {canCancel(booking.status) && (
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => {
                              setCancelTarget(booking);
                              setCancelReason("");
                              setCancelError(null);
                            }}
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Cancel
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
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
        title="Booking Details"
        description={detailBooking ? `Order ID: ${detailBooking.id}` : undefined}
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
              <span className="text-slate-500">Service</span>
              <span className="font-semibold text-slate-900">
                {detailBooking.service?.name ?? detailBooking.service_id}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Scheduled Date &amp; Time</span>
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
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Created At</span>
              <span className="text-slate-700">{formatDateTime(detailBooking.created_at)}</span>
            </div>
            <div className="border-t border-slate-100 pt-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Customer Notes
              </p>
              <p className="mt-1 text-slate-700 whitespace-pre-line">
                {detailBooking.notes || "No special instructions provided."}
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
        onClose={() => !isCancelling && setCancelTarget(null)}
        title="Cancel Booking"
        description={
          cancelTarget
            ? `Are you sure you want to cancel "${cancelTarget.service?.name ?? "this booking"}"?`
            : undefined
        }
        footer={
          <>
            <Button
              variant="outline"
              disabled={isCancelling}
              onClick={() => setCancelTarget(null)}
            >
              Keep Booking
            </Button>
            <Button variant="danger" isLoading={isCancelling} onClick={handleConfirmCancel}>
              Confirm Cancellation
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {cancelError && <Alert variant="error" message={cancelError} />}
          <Textarea
            label="Reason for cancellation (optional)"
            placeholder="Let us know why you need to cancel..."
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            maxLength={500}
          />
        </div>
      </Modal>
    </div>
  );
}
