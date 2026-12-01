export interface ValidationFieldError {
  field: string;
  message: string;
  type: string;
}

export interface ApiErrorDetail {
  code: string;
  message: string;
  details: ValidationFieldError[] | Record<string, unknown> | null;
}

export interface ApiErrorEnvelope {
  error: ApiErrorDetail;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
