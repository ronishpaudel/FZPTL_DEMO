import type { BookingStatus, UserRole } from "@/types";

const bookingStatusStyles: Record<BookingStatus, { label: string; classes: string }> = {
  PENDING: {
    label: "Pending",
    classes: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-600/20",
  },
  CONFIRMED: {
    label: "Confirmed",
    classes: "bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-600/20",
  },
  IN_PROGRESS: {
    label: "In Progress",
    classes: "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-600/20",
  },
  COMPLETED: {
    label: "Completed",
    classes: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20",
  },
  CANCELLED: {
    label: "Cancelled",
    classes: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20",
  },
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  const style = bookingStatusStyles[status];
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${style.classes}`}>
      {style.label}
    </span>
  );
}

export function RoleBadge({ role }: { role: UserRole }) {
  const isAdmin = role === "ADMIN";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
        isAdmin
          ? "bg-purple-50 text-purple-700 ring-1 ring-inset ring-purple-600/20"
          : "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-500/20"
      }`}
    >
      {isAdmin ? "Admin" : "Customer"}
    </span>
  );
}

export function AvailabilityBadge({ isAvailable, isActive = true }: { isAvailable: boolean; isActive?: boolean }) {
  if (!isActive) {
    return (
      <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-500/20">
        Inactive
      </span>
    );
  }
  return isAvailable ? (
    <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
      Available
    </span>
  ) : (
    <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-600/20">
      Unavailable
    </span>
  );
}
