import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Edit2, ImagePlus, Plus, Power, RotateCcw, Wrench } from "lucide-react";
import {
  Alert,
  AvailabilityBadge,
  Button,
  Card,
  CardContent,
  EmptyState,
  Input,
  Modal,
  Pagination,
  Select,
  TableSkeleton,
  Textarea,
} from "@/components/ui";
import { ApiClientError, getApiErrorMessage, getApiFieldErrors } from "@/lib/api";
import { formatCurrency, formatDuration } from "@/lib/formatters";
import { servicesApi } from "@/lib/servicesApi";
import type { PaginatedResponse, Service } from "@/types";

interface ServiceFormState {
  name: string;
  category: string;
  description: string;
  price: string;
  duration_minutes: string;
  is_available: boolean;
}

const emptyForm: ServiceFormState = {
  name: "",
  category: "",
  description: "",
  price: "",
  duration_minutes: "60",
  is_available: true,
};

export function AdminServicesPage() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [page, setPage] = useState(1);

  const [data, setData] = useState<PaginatedResponse<Service> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [form, setForm] = useState<ServiceFormState>(emptyForm);
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof ServiceFormState, string>>>({});
  const [formSubmitError, setFormSubmitError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [deactivateTarget, setDeactivateTarget] = useState<Service | null>(null);
  const [isDeactivating, setIsDeactivating] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const fetchServices = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      if (statusFilter === "all") {
        const response = await servicesApi.list({
          page,
          page_size: 10,
          search: debouncedSearch || undefined,
          include_inactive: true,
          sort_by: "created_at",
          sort_order: "desc",
        });
        setData(response);
      } else {
        const response = await servicesApi.list({
          page: 1,
          page_size: 100,
          search: debouncedSearch || undefined,
          include_inactive: true,
          sort_by: "created_at",
          sort_order: "desc",
        });
        const filteredItems = response.items.filter((svc) =>
          statusFilter === "active" ? svc.is_active : !svc.is_active,
        );
        const pageSize = 10;
        const total = filteredItems.length;
        const totalPages = Math.max(1, Math.ceil(total / pageSize));
        const safePage = Math.min(page, totalPages);
        const start = (safePage - 1) * pageSize;
        setData({
          items: filteredItems.slice(start, start + pageSize),
          total,
          page: safePage,
          page_size: pageSize,
          total_pages: totalPages,
        });
      }
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? getApiErrorMessage(err, "Failed to load services.")
          : "Failed to load services.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [page, debouncedSearch, statusFilter]);

  useEffect(() => {
    void fetchServices();
  }, [fetchServices]);

  const openCreateModal = () => {
    setEditingService(null);
    setForm(emptyForm);
    setFormErrors({});
    setFormSubmitError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (svc: Service) => {
    setEditingService(svc);
    setForm({
      name: svc.name,
      category: svc.category,
      description: svc.description,
      price: svc.price,
      duration_minutes: String(svc.duration_minutes),
      is_available: svc.is_available,
    });
    setFormErrors({});
    setFormSubmitError(null);
    setIsModalOpen(true);
  };

  const validateForm = (): boolean => {
    const errors: Partial<Record<keyof ServiceFormState, string>> = {};
    if (form.name.trim().length < 2) errors.name = "Service name must be at least 2 characters.";
    if (form.category.trim().length < 2) errors.category = "Category must be at least 2 characters.";
    if (form.description.trim().length < 5) {
      errors.description = "Description must be at least 5 characters.";
    }
    const trimmedPrice = form.price.trim();
    const priceNum = Number(trimmedPrice);
    if (trimmedPrice === "" || Number.isNaN(priceNum) || priceNum < 0) {
      errors.price = "Price must be a valid non-negative number.";
    } else if (!/^\d+(\.\d{1,2})?$/.test(trimmedPrice)) {
      errors.price = "Price can have at most 2 decimal places.";
    }
    const durationNum = Number(form.duration_minutes);
    if (!Number.isInteger(durationNum) || durationNum <= 0 || durationNum > 1440) {
      errors.duration_minutes = "Duration must be a whole number between 1 and 1440 minutes.";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSaveService = async (e: FormEvent) => {
    e.preventDefault();
    setFormSubmitError(null);
    if (!validateForm()) return;

    setIsSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        category: form.category.trim(),
        description: form.description.trim(),
        price: Number(form.price),
        duration_minutes: Number(form.duration_minutes),
        is_available: form.is_available,
      };
      if (editingService) {
        await servicesApi.update(editingService.id, payload);
        setFeedback(`Service "${payload.name}" updated.`);
      } else {
        await servicesApi.create(payload);
        setFeedback(`Service "${payload.name}" created.`);
      }
      setIsModalOpen(false);
      await fetchServices();
    } catch (err) {
      const serverFieldErrors = getApiFieldErrors(err);
      if (Object.keys(serverFieldErrors).length > 0) {
        setFormErrors({
          name: serverFieldErrors.name,
          category: serverFieldErrors.category,
          description: serverFieldErrors.description,
          price: serverFieldErrors.price,
          duration_minutes: serverFieldErrors.duration_minutes,
        });
      }
      setFormSubmitError(
        err instanceof ApiClientError
          ? getApiErrorMessage(err, "Could not save service.")
          : "Could not save service.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleAvailability = async (svc: Service) => {
    setError(null);
    try {
      await servicesApi.update(svc.id, { is_available: !svc.is_available });
      setFeedback(
        `"${svc.name}" marked as ${!svc.is_available ? "Available" : "Unavailable"}.`,
      );
      await fetchServices();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to update availability.");
    }
  };

  const handleReactivate = async (svc: Service) => {
    setError(null);
    try {
      await servicesApi.update(svc.id, { is_active: true, is_available: true });
      setFeedback(`"${svc.name}" has been reactivated.`);
      await fetchServices();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to reactivate service.");
    }
  };

  const handleDeactivateConfirm = async () => {
    if (!deactivateTarget) return;
    setIsDeactivating(true);
    try {
      await servicesApi.deactivate(deactivateTarget.id);
      setFeedback(`"${deactivateTarget.name}" has been deactivated.`);
      setDeactivateTarget(null);
      await fetchServices();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to deactivate service.");
    } finally {
      setIsDeactivating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#141413]">
            Service Management
          </h1>
          <p className="mt-1 text-sm sm:text-[15px] text-[#57564F]">
            Create services, update pricing, toggle availability, or deactivate retired offerings.
          </p>
        </div>
        <Button size="md" onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          Add New Service
        </Button>
      </div>

      {feedback && <Alert variant="success" message={feedback} />}
      {error && <Alert variant="error" message={error} onRetry={() => void fetchServices()} />}

      <Card>
        <CardContent className="pt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <Input
              placeholder="Search services by name, category, or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search admin services"
            />
          </div>
          <Select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as "all" | "active" | "inactive");
              setPage(1);
            }}
            options={[
              { value: "all", label: "All Services (Active & Inactive)" },
              { value: "active", label: "Active Only" },
              { value: "inactive", label: "Inactive Only" },
            ]}
          />
        </CardContent>
      </Card>

      {isLoading ? (
        <TableSkeleton rows={6} columns={6} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={<Wrench className="h-6 w-6" />}
          title="No services found"
          description="Create your first service offering or adjust your search filter."
          action={<Button onClick={openCreateModal}>Create Service</Button>}
        />
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Service</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Price</th>
                  <th className="px-5 py-3.5">Duration</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((svc) => (
                  <tr key={svc.id} className={!svc.is_active ? "bg-slate-50/60 opacity-80" : "hover:bg-slate-50/70"}>
                    <td className="px-5 py-4 max-w-xs">
                      <p className="font-semibold text-slate-900 truncate">{svc.name}</p>
                      <p className="text-xs text-slate-500 line-clamp-1">{svc.description}</p>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap text-slate-700">{svc.category}</td>
                    <td className="px-5 py-4 whitespace-nowrap font-semibold text-slate-900">
                      {formatCurrency(svc.price)}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap text-slate-600">
                      {formatDuration(svc.duration_minutes)}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <AvailabilityBadge isAvailable={svc.is_available} isActive={svc.is_active} />
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={() => openEditModal(svc)}>
                          <Edit2 className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        {svc.is_active ? (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => void handleToggleAvailability(svc)}
                            >
                              {svc.is_available ? "Pause" : "Enable"}
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => setDeactivateTarget(svc)}
                            >
                              <Power className="h-3.5 w-3.5" />
                              Deactivate
                            </Button>
                          </>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => void handleReactivate(svc)}
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Reactivate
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
        isOpen={isModalOpen}
        onClose={() => !isSaving && setIsModalOpen(false)}
        title={editingService ? "Edit Service" : "Create New Service"}
        description="Configure pricing, duration, and customer availability."
        footer={
          <>
            <Button variant="outline" disabled={isSaving} onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="service-form" isLoading={isSaving}>
              {editingService ? "Save Changes" : "Create Service"}
            </Button>
          </>
        }
      >
        <form id="service-form" onSubmit={handleSaveService} noValidate className="space-y-4">
          {formSubmitError && <Alert variant="error" message={formSubmitError} />}

          <Input
            label="Service Name"
            placeholder="e.g. Deep Home Cleaning"
            value={form.name}
            onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            error={formErrors.name}
            required
          />

          <Input
            label="Category"
            placeholder="e.g. Home Cleaning, Plumbing, IT Support"
            value={form.category}
            onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
            error={formErrors.category}
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Price (Rs.)"
              type="number"
              min={0}
              step="0.01"
              placeholder="99.00"
              value={form.price}
              onChange={(e) => setForm((prev) => ({ ...prev, price: e.target.value }))}
              error={formErrors.price}
              required
            />
            <Input
              label="Duration (Minutes)"
              type="number"
              min={1}
              max={1440}
              placeholder="60"
              value={form.duration_minutes}
              onChange={(e) => setForm((prev) => ({ ...prev, duration_minutes: e.target.value }))}
              error={formErrors.duration_minutes}
              required
            />
          </div>

          <Textarea
            label="Description"
            placeholder="Describe what is included in this service..."
            value={form.description}
            onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
            error={formErrors.description}
            rows={3}
            required
          />

          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-slate-700">Service Image</span>
            <label
              aria-disabled="true"
              className="flex items-center gap-3 rounded-lg border border-dashed border-[#D8D5CD] bg-[#F7F6F2] px-4 py-3 text-sm text-[#8A8880] cursor-not-allowed select-none"
            >
              <ImagePlus className="h-5 w-5 shrink-0 text-[#8A8880]" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-medium text-[#57564F]">Upload service cover image</p>
                <p className="text-xs text-[#8A8880]">PNG, JPG, or WEBP</p>
              </div>
              <input type="file" accept="image/*" disabled className="sr-only" />
            </label>
            <p className="text-xs text-slate-500">Image upload is currently not available.</p>
          </div>

          <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_available}
              onChange={(e) => setForm((prev) => ({ ...prev, is_available: e.target.checked }))}
              className="h-4 w-4 rounded border-[#D8D5CD] text-[#0F766E] focus:ring-[#0F766E]"
            />
            Available for customers to book immediately
          </label>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(deactivateTarget)}
        onClose={() => !isDeactivating && setDeactivateTarget(null)}
        title="Deactivate Service"
        description={`Deactivating "${deactivateTarget?.name}" hides it from customers while preserving existing booking history.`}
        footer={
          <>
            <Button
              variant="outline"
              disabled={isDeactivating}
              onClick={() => setDeactivateTarget(null)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              isLoading={isDeactivating}
              onClick={handleDeactivateConfirm}
            >
              Deactivate Service
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          You can reactivate this service anytime later from the Service Management table.
        </p>
      </Modal>
    </div>
  );
}
