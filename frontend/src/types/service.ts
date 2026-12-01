export interface Service {
  id: string;
  name: string;
  description: string;
  category: string;
  price: string; // Decimal serialized as string/number-safe from Numeric(10, 2)
  duration_minutes: number;
  is_available: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ServiceCreateRequest {
  name: string;
  description: string;
  category: string;
  price: number;
  duration_minutes: number;
  is_available?: boolean;
}

export interface ServiceUpdateRequest {
  name?: string;
  description?: string;
  category?: string;
  price?: number;
  duration_minutes?: number;
  is_available?: boolean;
  is_active?: boolean;
}

export type ServiceSortField = "created_at" | "price" | "name";
export type SortOrder = "asc" | "desc";

export interface ServiceListQuery {
  page?: number;
  page_size?: number;
  search?: string;
  category?: string;
  is_available?: boolean;
  include_inactive?: boolean;
  min_price?: number;
  max_price?: number;
  sort_by?: ServiceSortField;
  sort_order?: SortOrder;
}
