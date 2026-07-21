import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { AuthSession, Role } from "./types";
import { signIn as mockSignIn, signInAsRole as mockSignInAsRole, signOut as mockSignOut } from "./mockAuth";

const STORAGE_KEY = "njs.session.v1";

interface AuthContextValue {
  session: AuthSession | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signInAsRole: (role: Role) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setSession(JSON.parse(raw) as AuthSession);
    } catch {
      /* ignore */
    }
    setLoading(false);
  }, []);

  const persist = useCallback((s: AuthSession | null) => {
    setSession(s);
    if (typeof window !== "undefined") {
      if (s) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
      else window.localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      loading,
      signIn: async (email, password) => {
        const s = await mockSignIn(email, password);
        persist(s);
      },
      signInAsRole: async (role) => {
        const s = await mockSignInAsRole(role);
        persist(s);
      },
      signOut: async () => {
        await mockSignOut();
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
