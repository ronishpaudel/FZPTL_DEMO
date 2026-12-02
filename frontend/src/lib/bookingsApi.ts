import { api } from "@/lib/api";
import type {
  AdminOverviewStats,
  Booking,
  BookingCancelRequest,
  BookingCreateRequest,
  BookingListQuery,
  BookingStatusUpdateRequest,
  CustomerBookingStats,
  PaginatedResponse,
} from "@/types";

export const bookingsApi = {
  create(payload: BookingCreateRequest): Promise<Booking> {
    return api.post<Booking>("/bookings", payload);
  },

  listMine(query: BookingListQuery = {}): Promise<PaginatedResponse<Booking>> {
    return api.get<PaginatedResponse<Booking>>("/bookings/me", { ...query });
  },

  myStats(): Promise<CustomerBookingStats> {
    return api.get<CustomerBookingStats>("/bookings/me/stats");
  },

  getById(id: string): Promise<Booking> {
    return api.get<Booking>(`/bookings/${id}`);
  },

  cancelMine(id: string, payload: BookingCancelRequest = {}): Promise<Booking> {
    return api.patch<Booking>(`/bookings/${id}/cancel`, payload);
  },

  listAllAdmin(query: BookingListQuery = {}): Promise<PaginatedResponse<Booking>> {
    return api.get<PaginatedResponse<Booking>>("/admin/bookings", { ...query });
  },

  updateStatusAdmin(id: string, payload: BookingStatusUpdateRequest): Promise<Booking> {
    return api.patch<Booking>(`/admin/bookings/${id}/status`, payload);
  },

  adminStats(): Promise<AdminOverviewStats> {
    return api.get<AdminOverviewStats>("/admin/stats");
  },
};
