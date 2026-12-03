import { useCallback, useEffect, useState } from "react";
import { Clock, Eye, LayoutGrid, List, Search, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { Link } from "react-router-dom";
import { ServiceCover } from "@/components/services/ServiceCover";
import { ServiceTrustStrip } from "@/components/services/ServiceTrustStrip";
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
  TableSkeleton,
} from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { ApiClientError } from "@/lib/api";
import { formatCurrency, formatDuration } from "@/lib/formatters";
import { servicesApi } from "@/lib/servicesApi";
import type { PaginatedResponse, Service, ServiceSortField, SortOrder } from "@/types";

export function ServicesPage() {
  const { user } = useAuth();
  const [viewMode, setViewMode] = useState<"grid" | "table">(
    user?.role === "ADMIN" ? "table" : "grid",
  );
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
        page_size: viewMode === "grid" ? 9 : 10,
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
  }, [page, viewMode, debouncedSearch, category, availabilityFilter, minPrice, maxPrice, sortOption]);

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
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#141413]">
            Service Catalog
          </h1>
          <p className="mt-1 text-sm sm:text-[15px] text-[#57564F]">
            Explore verified services with upfront pricing, estimated duration, and open slot booking.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div
            className="inline-flex rounded-lg border border-[#E4E2DC] bg-white p-0.5"
            role="group"
            aria-label="Catalog view mode"
          >
            <button
              type="button"
              onClick={() => {
                setViewMode("grid");
                setPage(1);
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                viewMode === "grid"
                  ? "bg-[#141413] text-white"
                  : "text-[#57564F] hover:text-[#141413]"
              }`}
              aria-pressed={viewMode === "grid"}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              Showcase
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode("table");
                setPage(1);
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                viewMode === "table"
                  ? "bg-[#141413] text-white"
                  : "text-[#57564F] hover:text-[#141413]"
              }`}
              aria-pressed={viewMode === "table"}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              Table
            </button>
          </div>

          <Link to="/bookings/new">
            <Button size="md">Book a Service</Button>
          </Link>
        </div>
      </div>

      <ServiceTrustStrip />

      <Card>
        <CardContent className="pt-5 space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#57564F]">
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Search &amp; Filter
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
            <div className="sm:col-span-2 lg:col-span-3">
              <Input
                placeholder="Search services..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                aria-label="Search services"
              />
            </div>

            <div className="lg:col-span-2">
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
            </div>

            <div className="lg:col-span-2">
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
            </div>

            <div className="lg:col-span-3 grid grid-cols-2 gap-2.5">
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

            <div className="lg:col-span-2">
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
        viewMode === "grid" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <CardSkeleton key={idx} />
            ))}
          </div>
        ) : (
          <TableSkeleton rows={6} columns={6} />
        )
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
      ) : viewMode === "grid" ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {data.items.map((service) => (
              <Card
                key={service.id}
                className="group overflow-hidden flex flex-col justify-between hover:border-[#C8C5BC] transition-colors"
              >
                <div>
                  <Link to={`/services/${service.id}`} className="block relative">
                    <ServiceCover category={service.category} name={service.name} />
                    <div className="absolute top-3 left-3">
                      <span className="inline-flex items-center rounded-md bg-white/95 backdrop-blur-xs px-2.5 py-1 text-xs font-semibold text-[#141413] shadow-xs">
                        {service.category}
                      </span>
                    </div>
                    <div className="absolute top-3 right-3">
                      <AvailabilityBadge
                        isAvailable={service.is_available}
                        isActive={service.is_active}
                      />
                    </div>
                  </Link>

                  <CardContent className="pt-4 space-y-3">
                    <div>
                      <Link
                        to={`/services/${service.id}`}
                        className="text-lg font-semibold text-[#141413] hover:text-[#0F766E] transition-colors leading-snug block"
                      >
                        {service.name}
                      </Link>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#57564F]">
                        {service.description}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[#F0EFEA] flex items-center justify-between gap-2">
                      <div>
                        <span className="block text-[11px] uppercase tracking-wider text-[#8A8880]">
                          Upfront Price
                        </span>
                        <span className="text-xl font-bold text-[#141413]">
                          {formatCurrency(service.price)}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="block text-[11px] uppercase tracking-wider text-[#8A8880]">
                          Est. Duration
                        </span>
                        <span className="inline-flex items-center gap-1 text-sm font-medium text-[#141413]">
                          <Clock className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
                          {formatDuration(service.duration_minutes)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-[#0F766E] font-medium">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Price locked at booking · Free cancel before work starts</span>
                    </div>
                  </CardContent>
                </div>

                <CardFooter className="flex items-center gap-2.5">
                  <Link to={`/services/${service.id}`} className="flex-1">
                    <Button variant="outline" size="sm" className="w-full">
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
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
        </div>
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-xl border border-[#E4E2DC] bg-white">
            <table className="min-w-full divide-y divide-[#E4E2DC] text-sm">
              <thead className="bg-[#FAF9F5] text-left text-xs font-semibold uppercase tracking-wider text-[#57564F]">
                <tr>
                  <th className="px-5 py-3.5">Service</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Price</th>
                  <th className="px-5 py-3.5">Duration</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EFEA]">
                {data.items.map((service) => (
                  <tr key={service.id} className="hover:bg-[#FAF9F5]/80 transition-colors">
                    <td className="px-5 py-4 max-w-lg">
                      <div className="flex items-start gap-3.5">
                        <Link to={`/services/${service.id}`} className="shrink-0">
                          <ServiceCover
                            category={service.category}
                            name={service.name}
                            compact
                            className="h-14 w-20 rounded-lg border border-[#E4E2DC]"
                          />
                        </Link>
                        <div className="min-w-0">
                          <Link
                            to={`/services/${service.id}`}
                            className="text-[15px] font-semibold text-[#141413] hover:text-[#0F766E] transition-colors"
                          >
                            {service.name}
                          </Link>
                          <p className="mt-0.5 text-sm text-[#57564F] line-clamp-2">
                            {service.description}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center rounded-md bg-[#F0FDFA] px-2.5 py-1 text-xs font-medium text-[#0F766E]">
                        {service.category}
                      </span>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap text-[15px] font-semibold text-[#141413]">
                      {formatCurrency(service.price)}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap text-sm text-[#57564F]">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-4 w-4 text-[#8A8880]" aria-hidden="true" />
                        {formatDuration(service.duration_minutes)}
                      </span>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <AvailabilityBadge
                        isAvailable={service.is_available}
                        isActive={service.is_active}
                      />
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <Link to={`/services/${service.id}`}>
                          <Button variant="outline" size="sm">
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            View Details
                          </Button>
                        </Link>
                        {service.is_available && service.is_active ? (
                          <Link to={`/bookings/new?serviceId=${service.id}`}>
                            <Button size="sm">Book Now</Button>
                          </Link>
                        ) : (
                          <Button size="sm" disabled>
                            Unavailable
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
    </div>
  );
}
