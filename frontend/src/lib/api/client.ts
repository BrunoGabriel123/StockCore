import type { AuthSessionResponse } from "@/lib/auth/types";
import {
  ApiError,
  defaultMessageForStatus,
  mapHttpStatus,
  messageFromBody,
} from "./errors";

export function apiBaseUrl(): string {
  const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");
  return base ?? "/api";
}

interface FetchOptions extends RequestInit {
  skipAuth?: boolean;
  skipRefresh?: boolean;
}

let accessTokenMemory: string | null = null;
let refreshPromise: Promise<string | null> | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function getAccessToken(): string | null {
  return accessTokenMemory;
}

export function clearAccessToken(): void {
  accessTokenMemory = null;
}

export function setAccessToken(token: string): void {
  accessTokenMemory = token;
}

export function onUnauthorized(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export async function parseApiError(res: Response): Promise<ApiError> {
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    /* ignore */
  }
  const fallback = defaultMessageForStatus(res.status);
  return new ApiError(
    messageFromBody(body, fallback),
    res.status,
    mapHttpStatus(res.status),
  );
}

function mergeSignals(
  userSignal: AbortSignal | null | undefined,
): AbortSignal {
  const timeout = AbortSignal.timeout(20_000);
  if (!userSignal) return timeout;
  return AbortSignal.any([userSignal, timeout]);
}

async function rawFetch(url: string, options: FetchOptions): Promise<Response> {
  const signal = mergeSignals(options.signal);
  try {
    return await fetch(url, { ...options, signal });
  } catch (error) {
    if (options.signal?.aborted) {
      throw error;
    }
    throw new ApiError(
      defaultMessageForStatus(0),
      0,
      "NETWORK",
    );
  }
}

export async function refreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const res = await rawFetch(`${apiBaseUrl()}/auth/refresh`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        skipAuth: true,
        skipRefresh: true,
      });
      if (!res.ok) {
        clearAccessToken();
        return null;
      }
      const body = (await res.json()) as AuthSessionResponse;
      setAccessToken(body.accessToken);
      return body.accessToken;
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export async function apiFetch(
  path: string,
  options: FetchOptions = {},
): Promise<Response> {
  const url = path.startsWith("http")
    ? path
    : `${apiBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`;

  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (!options.skipAuth && accessTokenMemory) {
    headers.set("Authorization", `Bearer ${accessTokenMemory}`);
  }

  let res = await rawFetch(url, {
    ...options,
    headers,
    credentials: "include",
  });

  if (res.status === 401 && !options.skipAuth && !options.skipRefresh) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      headers.set("Authorization", `Bearer ${newToken}`);
      res = await rawFetch(url, {
        ...options,
        headers,
        credentials: "include",
      });
    } else {
      unauthorizedHandler?.();
    }
  }

  return res;
}

export async function apiJson<T>(
  path: string,
  options: FetchOptions = {},
): Promise<T> {
  const res = await apiFetch(path, options);
  if (res.status === 204) {
    return undefined as T;
  }
  if (!res.ok) {
    throw await parseApiError(res);
  }
  return (await res.json()) as T;
}

export async function loginRequest(
  email: string,
  password: string,
): Promise<AuthSessionResponse> {
  const res = await rawFetch(`${apiBaseUrl()}/auth/login`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
    skipAuth: true,
    skipRefresh: true,
  });
  if (!res.ok) {
    throw await parseApiError(res);
  }
  const body = (await res.json()) as AuthSessionResponse;
  setAccessToken(body.accessToken);
  return body;
}

export async function logoutRequest(): Promise<void> {
  try {
    await rawFetch(`${apiBaseUrl()}/auth/logout`, {
      method: "POST",
      credentials: "include",
      skipAuth: true,
      skipRefresh: true,
    });
  } finally {
    clearAccessToken();
  }
}

export async function meRequest() {
  return apiJson<import("@/lib/auth/types").AuthUser>("/auth/me");
}

export { ApiError } from "./errors";
