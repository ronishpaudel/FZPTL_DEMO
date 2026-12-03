import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { isSameDay, startOfToday } from "date-fns";
import dayjs from "dayjs";
import { ArrowLeft, CalendarCheck, Clock, ShieldCheck } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Alert,
  AvailabilityBadge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  DatePicker,
  MuiTimeClockField,
  Select,
  Skeleton,
  Textarea,
  type TimeValue,
} from "@/components/ui";
import { ApiClientError, getApiErrorMessage, getApiFieldErrors } from "@/lib/api";
import { bookingsApi } from "@/lib/bookingsApi";
import { formatCurrency, formatDuration } from "@/lib/formatters";
import { servicesApi } from "@/lib/servicesApi";
import type { Service } from "@/types";

export function CreateBookingPage() {
  const [searchParams] = useSearchParams();
  const initialServiceId = searchParams.get("serviceId") ?? "";
  const navigate = useNavigate();

  const [services, setServices] = useState<Service[]>([]);
  const [selectedServiceId, setSelectedServiceId] = useState(initialServiceId);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [selectedTime, setSelectedTime] = useState<TimeValue | null>(null);
  const [notes, setNotes] = useState("");

  const [isLoadingServices, setIsLoadingServices] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    serviceId?: string;
    date?: string;
    time?: string;
  }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadAvailableServices = useCallback(async () => {
    setIsLoadingServices(true);
    setLoadError(null);
    try {
      const response = await servicesApi.list({
        page: 1,
        page_size: 100,
        is_available: true,
        sort_by: "name",
        sort_order: "asc",
      });
      setServices(response.items);
      if (initialServiceId) {
        const exists = response.items.some((s) => s.id === initialServiceId);
        if (!exists) {
          try {
            const direct = await servicesApi.getById(initialServiceId);
            setServices((prev) => [direct, ...prev]);
          } catch {
            // Keep dropdown empty selection if invalid ID
          }
        }
      }
    } catch (err) {
      setLoadError(
        err instanceof ApiClientError ? err.message : "Unable to load available services.",
      );
    } finally {
      setIsLoadingServices(false);
    }
  }, [initialServiceId]);

  useEffect(() => {
    void loadAvailableServices();
  }, [loadAvailableServices]);

  const selectedService = useMemo(
    () => services.find((svc) => svc.id === selectedServiceId) ?? null,
    [services, selectedServiceId],
  );

  const combinedDateTime = useMemo(() => {
    if (!selectedDate || !selectedTime) return null;
    return new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate(),
      selectedTime.hours,
      selectedTime.minutes,
      0,
      0,
    );
  }, [selectedDate, selectedTime]);

  const minTimeForSelectedDay = useMemo(() => {
    if (!selectedDate || !isSameDay(selectedDate, new Date())) return undefined;
    return dayjs().add(1, "minute");
  }, [selectedDate]);

  const validate = (): boolean => {
    const errors: { serviceId?: string; date?: string; time?: string } = {};
    if (!selectedServiceId) {
      errors.serviceId = "Please select a service to book.";
    } else if (selectedService && (!selectedService.is_available || !selectedService.is_active)) {
      errors.serviceId = "This service is currently unavailable for booking.";
    }

    if (!selectedDate) {
      errors.date = "Please pick a booking date.";
    }
    if (!selectedTime) {
      errors.time = "Please pick a booking time from the clock.";
    }
    if (selectedDate && selectedTime && combinedDateTime && combinedDateTime.getTime() <= Date.now()) {
      errors.time = "Booking date and time must be in the future.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate() || !combinedDateTime) return;

    setIsSubmitting(true);
    try {
      await bookingsApi.create({
        service_id: selectedServiceId,
        scheduled_at: combinedDateTime.toISOString(),
        notes: notes.trim() || undefined,
      });
      navigate("/bookings", {
        replace: true,
        state: { successMessage: "Booking created successfully and is now pending confirmation." },
      });
    } catch (err) {
      const serverFieldErrors = getApiFieldErrors(err);
      if (Object.keys(serverFieldErrors).length > 0) {
        setFieldErrors({
          serviceId: serverFieldErrors.service_id,
          time: serverFieldErrors.scheduled_at,
        });
      }
      setSubmitError(
        err instanceof ApiClientError
          ? getApiErrorMessage(err, "Failed to create booking. Please try again.")
          : "Failed to create booking. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link
            to="/services"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#57564F] hover:text-[#0F766E]"
          >
            <ArrowLeft className="h-4 w-4" />
            Browse Services
          </Link>
          <h1 className="mt-2 text-2xl sm:text-[28px] font-bold tracking-tight text-[#141413]">
            Schedule a Booking
          </h1>
          <p className="mt-1 text-sm sm:text-[15px] text-[#57564F]">
            Choose your service, preferred date and time, and any special instructions.
          </p>
        </div>
      </div>

      {loadError && (
        <Alert variant="error" message={loadError} onRetry={() => void loadAvailableServices()} />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Booking Details</CardTitle>
            </CardHeader>
            <CardContent className="pt-5">
              {isLoadingServices ? (
                <div className="space-y-4">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-24 w-full" />
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  {submitError && <Alert variant="error" message={submitError} />}

                  <Select
                    label="Select Service"
                    placeholder="Choose a service..."
                    value={selectedServiceId}
                    onChange={(e) => setSelectedServiceId(e.target.value)}
                    error={fieldErrors.serviceId}
                    required
                    options={services.map((svc) => ({
                      value: svc.id,
                      label: `${svc.name} — ${formatCurrency(svc.price)} (${formatDuration(svc.duration_minutes)})`,
                    }))}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <DatePicker
                      label="Booking Date"
                      value={selectedDate}
                      onChange={(date) => {
                        setSelectedDate(date);
                        setFieldErrors((prev) => ({ ...prev, date: undefined }));
                      }}
                      minDate={startOfToday()}
                      placeholder="Select booking date..."
                      error={fieldErrors.date}
                      required
                    />

                    <MuiTimeClockField
                      label="Booking Time"
                      value={selectedTime}
                      onChange={(time) => {
                        setSelectedTime(time);
                        setFieldErrors((prev) => ({ ...prev, time: undefined }));
                      }}
                      minTime={minTimeForSelectedDay}
                      placeholder="Pick time..."
                      error={fieldErrors.time}
                      required
                    />
                  </div>

                  <p className="text-xs text-[#57564F]">
                    Scheduled in your local time. Overlapping bookings for the same service are prevented.
                  </p>

                  <Textarea
                    label="Service Notes / Address Details"
                    placeholder="Share gate codes, parking info, specific issues, or contact instructions..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={4}
                    maxLength={2000}
                    helperText={`${notes.length}/2000 characters`}
                  />

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <Link to="/services">
                      <Button variant="outline">Cancel</Button>
                    </Link>
                    <Button type="submit" isLoading={isSubmitting}>
                      <CalendarCheck className="h-4 w-4" />
                      Confirm Booking Request
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        </div>

        <div>
          <Card>
            <CardHeader>
              <CardTitle>Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="pt-5 space-y-4">
              {selectedService ? (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#0F766E] bg-[#F0FDFA] px-2.5 py-0.5 rounded-md">
                      {selectedService.category}
                    </span>
                    <AvailabilityBadge
                      isAvailable={selectedService.is_available}
                      isActive={selectedService.is_active}
                    />
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-900">{selectedService.name}</h4>
                    <p className="mt-1 text-xs text-slate-500 line-clamp-3">
                      {selectedService.description}
                    </p>
                  </div>
                  <div className="border-t border-slate-100 pt-3 space-y-2 text-sm">
                    <div className="flex items-center justify-between text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-4 w-4" />
                        Duration
                      </span>
                      <span className="font-medium text-slate-900">
                        {formatDuration(selectedService.duration_minutes)}
                      </span>
                    </div>
                    {combinedDateTime && (
                      <div className="flex items-center justify-between text-slate-600">
                        <span>Selected Slot</span>
                        <span className="font-mono-code text-xs font-medium text-slate-900">
                          {dayjs(combinedDateTime).format("MMM D, YYYY · hh:mm A")}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Estimated Total</span>
                      <span className="text-lg font-bold text-slate-900">
                        {formatCurrency(selectedService.price)}
                      </span>
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600 flex items-start gap-2">
                    <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      Your booking starts as <strong>PENDING</strong>. You can cancel anytime while it is Pending or Confirmed.
                    </span>
                  </div>
                </>
              ) : (
                <p className="text-sm text-slate-500">
                  Select a service on the left to preview pricing and duration details.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
