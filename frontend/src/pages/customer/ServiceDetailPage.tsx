import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, CalendarPlus, Clock, DollarSign, Tag } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import {
  Alert,
  AvailabilityBadge,
  Button,
  Card,
  CardContent,
  CardFooter,
  Skeleton,
} from "@/components/ui";
import { ApiClientError } from "@/lib/api";
import { formatCurrency, formatDateTime, formatDuration } from "@/lib/formatters";
import { servicesApi } from "@/lib/servicesApi";
import type { Service } from "@/types";

export function ServiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [service, setService] = useState<Service | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadService = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    try {
      const result = await servicesApi.getById(id);
      setService(result);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Failed to load service details.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadService();
  }, [loadService]);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <Link
          to="/services"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Service Catalog
        </Link>
      </div>

      {error && <Alert variant="error" message={error} onRetry={() => void loadService()} />}

      {isLoading ? (
        <Card>
          <CardContent className="p-6 space-y-4">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-24 w-full" />
            <div className="grid grid-cols-3 gap-4 pt-2">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          </CardContent>
        </Card>
      ) : service ? (
        <Card>
          <CardContent className="p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                <Tag className="h-3.5 w-3.5" />
                {service.category}
              </span>
              <AvailabilityBadge
                isAvailable={service.is_available}
                isActive={service.is_active}
              />
            </div>

            <div className="space-y-3">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                {service.name}
              </h1>
              <p className="text-slate-600 leading-relaxed whitespace-pre-line">
                {service.description}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <DollarSign className="h-4 w-4 text-indigo-600" />
                  Price
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {formatCurrency(service.price)}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Clock className="h-4 w-4 text-indigo-600" />
                  Estimated Duration
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {formatDuration(service.duration_minutes)}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">Last Updated</p>
                <p className="mt-2 text-sm font-semibold text-slate-800">
                  {formatDateTime(service.updated_at)}
                </p>
              </div>
            </div>

            {!service.is_available && (
              <Alert
                variant="warning"
                title="Currently Unavailable"
                message="This service is temporarily paused and cannot be booked right now."
              />
            )}
          </CardContent>

          <CardFooter className="flex flex-col sm:flex-row items-center justify-between gap-3 px-6 sm:px-8 py-4">
            <p className="text-xs text-slate-500">
              Price is locked at booking time to protect your order total.
            </p>
            {service.is_available && service.is_active ? (
              <Link to={`/bookings/new?serviceId=${service.id}`} className="w-full sm:w-auto">
                <Button className="w-full sm:w-auto">
                  <CalendarPlus className="h-4 w-4" />
                  Book This Service
                </Button>
              </Link>
            ) : (
              <Button disabled className="w-full sm:w-auto">
                Unavailable for Booking
              </Button>
            )}
          </CardFooter>
        </Card>
      ) : null}
    </div>
  );
}
