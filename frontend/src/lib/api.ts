import type { ApiErrorDetail, ApiErrorEnvelope, ValidationFieldError } from "@/types";
import { clearAccessToken, getAccessToken } from "./storage";

const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1").replace(/\/$/, "");

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: ApiErrorDetail["details"];

  constructor(status: number, code: string, message: string, details: ApiErrorDetail["details"] = null) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type UnauthorizedHandler = () => void;
let onUnauthorizedCallback: UnauthorizedHandler | null = null;

export function registerUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  onUnauthorizedCallback = handler;
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  params?: Record<string, string | number | boolean | undefined | null>;
  skipAuth?: boolean;
}

function buildUrl(path: string, params?: RequestOptions["params"]): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(`${API_BASE_URL}${normalizedPath}`);

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    });
  }

  return url.toString();
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, params, skipAuth = false, headers: customHeaders, ...rest } = options;

  const headers = new Headers(customHeaders);
  headers.set("Accept", "application/json");

  if (body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  if (!skipAuth) {
    const token = getAccessToken();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  const response = await fetch(buildUrl(path, params), {
    ...rest,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const data: unknown = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    if (response.status === 401 && !skipAuth) {
      clearAccessToken();
      onUnauthorizedCallback?.();
    }

    if (data && typeof data === "object" && "error" in data) {
      const envelope = data as ApiErrorEnvelope;
      throw new ApiClientError(
        response.status,
        envelope.error.code,
        envelope.error.message,
        envelope.error.details ?? null,
      );
    }

    throw new ApiClientError(
      response.status,
      `HTTP_${response.status}`,
      typeof data === "string" && data ? data : "Request failed. Please try again.",
    );
  }

  return data as T;
}

export const api = {
  get: <T>(path: string, params?: RequestOptions["params"], skipAuth = false) =>
    apiRequest<T>(path, { method: "GET", params, skipAuth }),
  post: <T>(path: string, body?: unknown, skipAuth = false) =>
    apiRequest<T>(path, { method: "POST", body, skipAuth }),
  patch: <T>(path: string, body?: unknown) =>
    apiRequest<T>(path, { method: "PATCH", body }),
  delete: <T>(path: string) =>
    apiRequest<T>(path, { method: "DELETE" }),
};

function isValidationFieldError(item: unknown): item is ValidationFieldError {
  return (
    typeof item === "object" &&
    item !== null &&
    "field" in item &&
    "message" in item &&
    typeof (item as ValidationFieldError).field === "string" &&
    typeof (item as ValidationFieldError).message === "string"
  );
}

export function getApiFieldErrors(err: unknown): Record<string, string> {
  if (!(err instanceof ApiClientError) || !Array.isArray(err.details)) {
    return {};
  }
  const mapped: Record<string, string> = {};
  for (const item of err.details) {
    if (isValidationFieldError(item) && item.field && !mapped[item.field]) {
      mapped[item.field] = item.message;
    }
  }
  return mapped;
}

export function getApiErrorMessage(err: unknown, fallback: string): string {
  if (!(err instanceof ApiClientError)) {
    return fallback;
  }
  if (Array.isArray(err.details) && err.details.length > 0) {
    const messages = err.details
      .filter(isValidationFieldError)
      .map((item) => (item.field ? `${item.field}: ${item.message}` : item.message));
    if (messages.length > 0) {
      return messages.join(" • ");
    }
  }
  return err.message || fallback;
}
