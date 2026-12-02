import { api } from "@/lib/api";
import type { PaginatedResponse, User, UserListQuery } from "@/types";

export const usersApi = {
  list(query: UserListQuery = {}): Promise<PaginatedResponse<User>> {
    return api.get<PaginatedResponse<User>>("/users", { ...query });
  },
};
