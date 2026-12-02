export type UserRole = "CUSTOMER" | "ADMIN";

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface RegisterRequest {
  email: string;
  full_name: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: "bearer";
  user: User;
}

export interface UserListQuery {
  page?: number;
  page_size?: number;
  search?: string;
  role?: UserRole;
  sort_by?: "created_at" | "full_name" | "email";
  sort_order?: "asc" | "desc";
}
