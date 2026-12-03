import { useCallback, useEffect, useState } from "react";
import { Clock, Search, SlidersHorizontal } from "lucide-react";
import { Link } from "react-router-dom";
import {
  Alert,
  AvailabilityBadge,
  Button,
  Card,
  CardContent,
  CardFooter,
  CardSkeleton,
  EmptyState,
  Input,
  Pagination,
  Select,
} from "@/components/ui";
import { ApiClientError } from "@/lib/api";
import { formatCurrency, formatDuration } from "@/lib/formatters";
import { servicesApi } from "@/lib/servicesApi";
import type { PaginatedResponse, Service, ServiceSortField, SortOrder } from "@/types";

export function ServicesPage() {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [category, setCategory] = useState("");
  const [availabilityFilter, setAvailabilityFilter] = useState<"all" | "available">("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sortOption, setSortOption] = useState("created_at:desc");
  const [page, setPage] = useState(1);

  const [categories, setCategories] = useState<string[]>([]);
  const [data, setData] = useState<PaginatedResponse<Service> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    servicesApi
      .categories()
      .then(setCategories)
      .catch(() => {
        // Non-blocking: category dropdown simply falls back to empty
      });
  }, []);

  const fetchServices = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    const [sortBy, sortOrder] = sortOption.split(":") as [ServiceSortField, SortOrder];
    const parsedMin = minPrice !== "" ? Number(minPrice) : undefined;
    const parsedMax = maxPrice !== "" ? Number(maxPrice) : undefined;

    try {
      const response = await servicesApi.list({
        page,
        page_size: 9,
        search: debouncedSearch || undefined,
        category: category || undefined,
        is_available: availabilityFilter === "available" ? true : undefined,
        min_price: parsedMin !== undefined && !Number.isNaN(parsedMin) ? parsedMin : undefined,
        max_price: parsedMax !== undefined && !Number.isNaN(parsedMax) ? parsedMax : undefined,
        sort_by: sortBy,
        sort_order: sortOrder,
      });
      setData(response);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Failed to load services. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [page, debouncedSearch, category, availabilityFilter, minPrice, maxPrice, sortOption]);

  useEffect(() => {
    void fetchServices();
  }, [fetchServices]);

  const resetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setCategory("");
    setAvailabilityFilter("all");
    setMinPrice("");
    setMaxPrice("");
    setSortOption("created_at:desc");
    setPage(1);
  };

  const hasActiveFilters =
    Boolean(debouncedSearch) ||
    Boolean(category) ||
    availabilityFilter !== "all" ||
    minPrice !== "" ||
    maxPrice !== "";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Service Catalog</h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse available services, inspect pricing, and schedule a booking.
          </p>
        </div>
        <Link to="/bookings/new">
          <Button>Book a Service</Button>
        </Link>
      </div>

      <Card>
        <CardContent className="pt-5 space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Search &amp; Filter
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div className="lg:col-span-2 relative">
              <Input
                placeholder="Search services by name or keyword..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                aria-label="Search services"
              />
            </div>

            <Select
              aria-label="Filter by category"
              placeholder="All Categories"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              options={categories.map((cat) => ({ value: cat, label: cat }))}
            />

            <Select
              aria-label="Filter by availability"
              value={availabilityFilter}
              onChange={(e) => {
                setAvailabilityFilter(e.target.value as "all" | "available");
                setPage(1);
              }}
              options={[
                { value: "all", label: "All Availability" },
                { value: "available", label: "Available Only" },
              ]}
            />

            <div className="grid grid-cols-2 gap-2">
              <Input
                type="number"
                min={0}
                placeholder="Min Rs."
                aria-label="Minimum price"
                value={minPrice}
                onChange={(e) => {
                  setMinPrice(e.target.value);
                  setPage(1);
                }}
              />
              <Input
                type="number"
                min={0}
                placeholder="Max Rs."
                aria-label="Maximum price"
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <Select
              aria-label="Sort services"
              value={sortOption}
              onChange={(e) => {
                setSortOption(e.target.value);
                setPage(1);
              }}
              options={[
                { value: "created_at:desc", label: "Newest First" },
                { value: "price:asc", label: "Price: Low to High" },
                { value: "price:desc", label: "Price: High to Low" },
                { value: "name:asc", label: "Name: A to Z" },
              ]}
            />
          </div>

          {hasActiveFilters && (
            <div className="flex justify-end">
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                Clear all filters
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {error && <Alert variant="error" message={error} onRetry={() => void fetchServices()} />}

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, idx) => (
            <CardSkeleton key={idx} />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={<Search className="h-6 w-6" />}
          title="No services match your filters"
          description="Try clearing your search terms or adjusting the category and price range."
          action={
            hasActiveFilters ? (
              <Button variant="outline" onClick={resetFilters}>
                Reset Filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {data.items.map((service) => (
              <Card key={service.id} className="flex flex-col justify-between hover:border-slate-300 transition-colors">
                <CardContent className="pt-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center rounded-md bg-[#F0FDFA] px-2.5 py-0.5 text-xs font-medium text-[#0F766E]">
                      {service.category}
                    </span>
                    <AvailabilityBadge
                      isAvailable={service.is_available}
                      isActive={service.is_active}
                    />
                  </div>

                  <div>
                    <Link
                      to={`/services/${service.id}`}
                      className="text-lg font-semibold text-[#141413] hover:text-[#0F766E] transition-colors line-clamp-1"
                    >
                      {service.name}
                    </Link>
                    <p className="mt-1.5 text-sm text-slate-600 line-clamp-3">
                      {service.description}
                    </p>
                  </div>

                  <div className="pt-2 flex items-center justify-between text-sm">
                    <span className="text-xl font-bold text-slate-900">
                      {formatCurrency(service.price)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <Clock className="h-4 w-4" aria-hidden="true" />
                      {formatDuration(service.duration_minutes)}
                    </span>
                  </div>
                </CardContent>

                <CardFooter className="flex items-center gap-2">
                  <Link to={`/services/${service.id}`} className="flex-1">
                    <Button variant="outline" size="sm" className="w-full">
                      View Details
                    </Button>
                  </Link>
                  {service.is_available && service.is_active ? (
                    <Link to={`/bookings/new?serviceId=${service.id}`} className="flex-1">
                      <Button size="sm" className="w-full">
                        Book Now
                      </Button>
                    </Link>
                  ) : (
                    <Button size="sm" className="flex-1" disabled>
                      Unavailable
                    </Button>
                  )}
                </CardFooter>
              </Card>
            ))}
          </div>

          <Pagination
            page={data.page}
            totalPages={data.total_pages}
            total={data.total}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
