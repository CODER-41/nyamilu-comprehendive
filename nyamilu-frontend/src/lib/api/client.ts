const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

let accessToken: string | null = null;
let refreshToken: string | null = null;

// AuthContext registers this once on mount. Called when refresh itself
// fails (refresh token expired/revoked) — client.ts has no business
// touching localStorage or routing directly, so it just reports "you're
// logged out now" and lets AuthContext decide what to do about it.
let onSessionExpired: (() => void) | null = null;

export function setTokens(tokens: { accessToken: string | null; refreshToken: string | null }) {
  accessToken = tokens.accessToken;
  refreshToken = tokens.refreshToken;
}

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function registerSessionExpiredHandler(handler: () => void) {
  onSessionExpired = handler;
}

interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

// Guards against multiple simultaneous 401s each firing their own
// refresh call — every concurrent request awaits the same in-flight
// refresh promise instead of racing to hit /refresh multiple times.
let refreshPromise: Promise<void> | null = null;

async function performRefresh(): Promise<void> {
  if (!refreshToken) throw new Error("No refresh token available.");

  const res = await fetch(`${API_BASE_URL}/api/v1/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: refreshToken }),
  });

  if (!res.ok) {
    accessToken = null;
    refreshToken = null;
    throw new Error("Refresh token invalid or expired.");
  }

  const tokens = (await res.json()) as TokenResponse;
  accessToken = tokens.access_token;
  refreshToken = tokens.refresh_token;
}

async function refreshOnce(): Promise<void> {
  if (!refreshPromise) {
    refreshPromise = performRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

async function rawRequest(path: string, options: RequestInit): Promise<Response> {
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  return fetch(`${API_BASE_URL}${path}`, { ...options, headers });
}

async function request<T>(path: string, options: RequestInit = {}, isRetry = false): Promise<T> {
  const res = await rawRequest(path, options);

  if (res.status === 401 && !isRetry && refreshToken) {
    try {
      await refreshOnce();
    } catch {
      onSessionExpired?.();
      throw new ApiError(401, "Session expired. Please sign in again.", "SESSION_EXPIRED");
    }
    return request<T>(path, options, true);
  }

  if (!res.ok) {
    if (res.status === 401) onSessionExpired?.();
    let message = `Request failed with status ${res.status}`;
    let code: string | undefined;
    try {
      const body = await res.json();
      message = body?.error?.message ?? message;
      code = body?.error?.code;
    } catch {
      /* body wasn't JSON or was empty */
    }
    throw new ApiError(res.status, message, code);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const api = {
  get: <T>(path: string) => request<T>(path, { method: "GET" }),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
};