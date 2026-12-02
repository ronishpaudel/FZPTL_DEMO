import type { User } from "./auth";
import type { Service } from "./service";

export type BookingStatus =
  | "PENDING"
  | "CONFIRMED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

export const ALLOWED_BOOKING_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["IN_PROGRESS", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
};

export interface Booking {
  id: string;
  customer_id: string;
  service_id: string;
  scheduled_at: string; // ISO-8601 UTC timestamp
  status: BookingStatus;
  total_price: string;
  notes: string | null;
  cancellation_reason: string | null;
  created_at: string;
  updated_at: string;
  service?: Service;
  customer?: User;
}

export interface BookingCreateRequest {
  service_id: string;
  scheduled_at: string; // ISO-8601 UTC timestamp
  notes?: string;
}

export interface BookingCancelRequest {
  cancellation_reason?: string;
}

export interface BookingStatusUpdateRequest {
  status: BookingStatus;
  cancellation_reason?: string;
}

export interface BookingListQuery {
  page?: number;
  page_size?: number;
  status?: BookingStatus;
  date_from?: string;
  date_to?: string;
  service_id?: string;
  customer_id?: string;
  sort_by?: "scheduled_at" | "created_at";
  sort_order?: "asc" | "desc";
}

export interface CustomerBookingStats {
  total: number;
  pending: number;
  confirmed: number;
  in_progress: number;
  completed: number;
  cancelled: number;
}

export interface AdminOverviewStats {
  total_bookings: number;
  pending_bookings: number;
  confirmed_bookings: number;
  in_progress_bookings: number;
  completed_bookings: number;
  cancelled_bookings: number;
  total_services: number;
  active_services: number;
  total_customers: number;
  completed_revenue: string;
}
