import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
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
  Input,
  Select,
  Skeleton,
  Textarea,
} from "@/components/ui";
import { ApiClientError } from "@/lib/api";
import { bookingsApi } from "@/lib/bookingsApi";
import { formatCurrency, formatDuration } from "@/lib/formatters";
import { servicesApi } from "@/lib/servicesApi";
import type { Service } from "@/types";

function getMinLocalDateTime(): string {
  const now = new Date(Date.now() + 5 * 60 * 1000);
  const offsetMs = now.getTimezoneOffset() * 60 * 1000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function CreateBookingPage() {
  const [searchParams] = useSearchParams();
  const initialServiceId = searchParams.get("serviceId") ?? "";
  const navigate = useNavigate();

  const [services, setServices] = useState<Service[]>([]);
  const [selectedServiceId, setSelectedServiceId] = useState(initialServiceId);
  const [scheduledLocal, setScheduledLocal] = useState("");
  const [notes, setNotes] = useState("");

  const [isLoadingServices, setIsLoadingServices] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ serviceId?: string; scheduledAt?: string }>({});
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
          // Fetch directly in case it is unavailable or on a deeper list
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

  const validate = (): boolean => {
    const errors: { serviceId?: string; scheduledAt?: string } = {};
    if (!selectedServiceId) {
      errors.serviceId = "Please select a service to book.";
    } else if (selectedService && (!selectedService.is_available || !selectedService.is_active)) {
      errors.serviceId = "This service is currently unavailable for booking.";
    }

    if (!scheduledLocal) {
      errors.scheduledAt = "Please choose a booking date and time.";
    } else {
      const parsed = new Date(scheduledLocal);
      if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
        errors.scheduledAt = "Booking date and time must be in the future.";
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const scheduledIsoUtc = new Date(scheduledLocal).toISOString();
      await bookingsApi.create({
        service_id: selectedServiceId,
        scheduled_at: scheduledIsoUtc,
        notes: notes.trim() || undefined,
      });
      navigate("/bookings", {
        replace: true,
        state: { successMessage: "Booking created successfully and is now pending confirmation." },
      });
    } catch (err) {
      if (err instanceof ApiClientError) {
        setSubmitError(err.message);
      } else {
        setSubmitError("Failed to create booking. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link
            to="/services"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-indigo-600"
          >
            <ArrowLeft className="h-4 w-4" />
            Browse Services
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Schedule a Booking
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Choose your service, preferred date/time, and any special instructions.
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

                  <Input
                    label="Preferred Date & Time"
                    type="datetime-local"
                    min={getMinLocalDateTime()}
                    value={scheduledLocal}
                    onChange={(e) => setScheduledLocal(e.target.value)}
                    error={fieldErrors.scheduledAt}
                    helperText="Times are converted to UTC automatically. Overlapping slots for the same service are prevented."
                    required
                  />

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
                    <span className="text-xs font-medium text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-md">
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
