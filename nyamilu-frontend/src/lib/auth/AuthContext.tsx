import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { AuthSession, Role } from "./types";
import {
  signIn as doSignIn,
  signInAsRole as doSignInAsRole,
  signOut as doSignOut,
  restoreToken,
} from "./authService";
import { registerSessionExpiredHandler } from "@/lib/api/client";

const STORAGE_KEY = "njs.session.v1";

interface AuthContextValue {
  session: AuthSession | null;
  loading: boolean;
  signIn: (identifier: string, password: string) => Promise<void>;
  signInAsRole: (role: Role) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(true);

  const persist = useCallback((s: AuthSession | null) => {
    setSession(s);
    if (typeof window !== "undefined") {
      if (s) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
      else window.localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  useEffect(() => {
    registerSessionExpiredHandler(() => {
      persist(null);
    });
  }, [persist]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AuthSession;
        setSession(parsed);
        restoreToken(parsed);
      }
    } catch {
      /* ignore */
    }
    setLoading(false);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      loading,
      signIn: async (identifier, password) => {
        const s = await doSignIn(identifier, password);
        persist(s);
      },
      signInAsRole: async (role) => {
        const s = await doSignInAsRole(role);
        persist(s);
      },
      signOut: async () => {
        await doSignOut();
        persist(null);
      },
    }),
    [session, loading, persist],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}