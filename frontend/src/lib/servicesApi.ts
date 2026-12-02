import { api } from "@/lib/api";
import type {
  PaginatedResponse,
  Service,
  ServiceCreateRequest,
  ServiceListQuery,
  ServiceUpdateRequest,
} from "@/types";

export const servicesApi = {
  list(query: ServiceListQuery = {}): Promise<PaginatedResponse<Service>> {
    return api.get<PaginatedResponse<Service>>("/services", { ...query });
  },

  categories(): Promise<string[]> {
    return api.get<string[]>("/services/categories");
  },

  getById(id: string): Promise<Service> {
    return api.get<Service>(`/services/${id}`);
  },

  create(payload: ServiceCreateRequest): Promise<Service> {
    return api.post<Service>("/services", payload);
  },

  update(id: string, payload: ServiceUpdateRequest): Promise<Service> {
    return api.patch<Service>(`/services/${id}`, payload);
  },

  deactivate(id: string): Promise<void> {
    return api.delete<void>(`/services/${id}`);
  },
};
