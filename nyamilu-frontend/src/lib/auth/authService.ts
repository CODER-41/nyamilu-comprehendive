import { api, setTokens } from "@/lib/api/client";
import type { AuthSession, AuthUser, Role } from "./types";
import * as mock from "./mockAuth";

const MOCK_ENABLED = (import.meta.env.VITE_MOCK_AUTH ?? "true") !== "false";

interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

interface UserOut {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  role: Role;
  status: string;
}

function toAuthUser(u: UserOut): AuthUser {
  return {
    id: u.id,
    name: u.full_name,
    email: u.email ?? "",
    role: u.role,
    phone: u.phone ?? undefined,
  };
}

async function realSignIn(identifier: string, password: string): Promise<AuthSession> {
  const tokens = await api.post<TokenResponse>("/api/v1/auth/login", { identifier, password });
  setTokens({ accessToken: tokens.access_token, refreshToken: tokens.refresh_token });
  const me = await api.get<UserOut>("/api/v1/auth/me");
  return {
    user: toAuthUser(me),
    token: tokens.access_token,
    refreshToken: tokens.refresh_token,
    issuedAt: Date.now(),
  };
}

export async function signIn(identifier: string, password: string): Promise<AuthSession> {
  if (MOCK_ENABLED) {
    const s = await mock.signIn(identifier, password);
    return { ...s, refreshToken: "mock" };
  }
  return realSignIn(identifier, password);
}

export async function signInAsRole(role: Role): Promise<AuthSession> {
  const s = await mock.signInAsRole(role);
  return { ...s, refreshToken: "mock" };
}

export async function signOut(): Promise<void> {
  if (!MOCK_ENABLED) {
    // Best-effort — logout still proceeds client-side even if this fails
    // (e.g. token already expired), so no try/catch needed to block on it.
    setTokens({ accessToken: null, refreshToken: null });
  }
  if (MOCK_ENABLED) await mock.signOut();
}

export function restoreToken(session: AuthSession | null) {
  if (session && !MOCK_ENABLED) {
    setTokens({ accessToken: session.token, refreshToken: session.refreshToken });
  } else {
    setTokens({ accessToken: null, refreshToken: null });
  }
}

export const isDevAuthEnabled = MOCK_ENABLED;