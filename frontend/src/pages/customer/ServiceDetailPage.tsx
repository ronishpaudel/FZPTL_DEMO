import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, CalendarCheck, CalendarPlus, Clock, Lock, ShieldCheck, Tag } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { ServiceCover } from "@/components/services/ServiceCover";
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
    <div className="w-full space-y-6">
      <div>
        <Link
          to="/services"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#57564F] hover:text-[#0F766E]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Service Catalog
        </Link>
      </div>

      {error && <Alert variant="error" message={error} onRetry={() => void loadService()} />}

      {isLoading ? (
        <Card className="overflow-hidden" aria-busy="true">
          <Skeleton className="h-56 sm:h-64 w-full rounded-none" />
          <CardContent className="p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between">
              <Skeleton className="h-6 w-28 rounded-full" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
            <div className="space-y-3">
              <Skeleton className="h-8 w-2/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-2/3" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="rounded-xl border border-[#E4E2DC] bg-[#FAF9F5] p-4 space-y-2">
                <Skeleton className="h-3.5 w-16" />
                <Skeleton className="h-7 w-24" />
              </div>
              <div className="rounded-xl border border-[#E4E2DC] bg-[#FAF9F5] p-4 space-y-2">
                <Skeleton className="h-3.5 w-28" />
                <Skeleton className="h-7 w-20" />
              </div>
              <div className="rounded-xl border border-[#E4E2DC] bg-[#FAF9F5] p-4 space-y-2">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-5 w-32" />
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col sm:flex-row items-center justify-between gap-3 px-6 sm:px-8 py-4">
            <Skeleton className="h-4 w-64" />
            <Skeleton className="h-9 w-40 rounded-lg" />
          </CardFooter>
        </Card>
      ) : service ? (
        <Card className="overflow-hidden">
          <div className="relative">
            <ServiceCover
              category={service.category}
              name={service.name}
              className="h-56 sm:h-72 w-full"
            />
            <div className="absolute top-4 left-4 flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 backdrop-blur-xs px-3 py-1 text-xs font-semibold text-[#141413] shadow-xs">
                <Tag className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
                {service.category}
              </span>
            </div>
            <div className="absolute top-4 right-4">
              <AvailabilityBadge
                isAvailable={service.is_available}
                isActive={service.is_active}
              />
            </div>
          </div>

          <CardContent className="p-6 sm:p-8 space-y-6">
            <div className="space-y-3">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#141413]">
                {service.name}
              </h1>
              <p className="text-[15px] text-[#57564F] leading-relaxed whitespace-pre-line">
                {service.description}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
              <div className="rounded-xl border border-[#E4E2DC] bg-[#FAF9F5] p-4">
                <p className="text-xs font-medium uppercase tracking-wider text-[#57564F]">
                  Upfront Price
                </p>
                <p className="mt-1.5 text-2xl font-bold text-[#141413]">
                  {formatCurrency(service.price)}
                </p>
              </div>

              <div className="rounded-xl border border-[#E4E2DC] bg-[#FAF9F5] p-4">
                <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#57564F]">
                  <Clock className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
                  Estimated Duration
                </p>
                <p className="mt-1.5 text-2xl font-bold text-[#141413]">
                  {formatDuration(service.duration_minutes)}
                </p>
              </div>

              <div className="rounded-xl border border-[#E4E2DC] bg-[#FAF9F5] p-4">
                <p className="text-xs font-medium uppercase tracking-wider text-[#57564F]">
                  Last Updated
                </p>
                <p className="mt-2 text-sm font-semibold text-[#141413]">
                  {formatDateTime(service.updated_at)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-[#F0EFEA] pt-5">
              <div className="flex items-start gap-2.5 text-xs text-[#57564F]">
                <Lock className="h-4 w-4 text-[#0F766E] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#141413]">Fixed Booking Price</p>
                  <p className="mt-0.5">Guaranteed at {formatCurrency(service.price)} when booked.</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 text-xs text-[#57564F]">
                <CalendarCheck className="h-4 w-4 text-[#0F766E] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#141413]">Reserved Time Slot</p>
                  <p className="mt-0.5">Your chosen time cannot be booked by someone else.</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 text-xs text-[#57564F]">
                <ShieldCheck className="h-4 w-4 text-[#0F766E] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#141413]">Easy Cancellation</p>
                  <p className="mt-0.5">Cancel anytime while status is Pending or Confirmed.</p>
                </div>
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
            <p className="text-xs text-[#57564F]">
              Booking starts as Pending and includes full order status tracking.
            </p>
            {service.is_available && service.is_active ? (
              <Link to={`/bookings/new?serviceId=${service.id}`} className="w-full sm:w-auto">
                <Button className="w-full sm:w-auto">
                  <CalendarPlus className="h-4 w-4" aria-hidden="true" />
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
