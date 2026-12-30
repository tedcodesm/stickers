"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react";
import { useRouter } from "next/navigation";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string;
}

export interface LoginResult {
  user: AuthUser | null;
  isAdmin: boolean;
  redirectTo?: string;
}

interface RegisterInput {
  name: string;
  email: string;
  phone?: string;
  password: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isAdmin: boolean;
  loading: boolean;
  refreshUser: () => Promise<void>;
  login: (identifier: string, password: string) => Promise<LoginResult>;
  register: (input: RegisterInput) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function parseJson<T>(res: Response): Promise<T & { error?: string }> {
  const raw = await res.text();
  try {
    return (raw ? JSON.parse(raw) : {}) as T & { error?: string };
  } catch {
    throw new Error(`Unexpected response (HTTP ${res.status})`);
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) {
        setUser(null);
        setIsAdmin(false);
        return;
      }
      const data = await parseJson<{ user?: AuthUser | null; isAdmin?: boolean }>(res);
      setUser(data.user ?? null);
      setIsAdmin(Boolean(data.isAdmin));
    } catch {
      setUser(null);
      setIsAdmin(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        const data = await parseJson<{ user?: AuthUser | null; isAdmin?: boolean }>(res);
        if (!cancelled) {
          setUser(res.ok ? (data.user ?? null) : null);
          setIsAdmin(res.ok ? Boolean(data.isAdmin) : false);
        }
      } catch {
        if (!cancelled) {
          setUser(null);
          setIsAdmin(false);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(
    async (identifier: string, password: string): Promise<LoginResult> => {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: identifier, password }),
      });
      const data = await parseJson<{
        user?: AuthUser | null;
        isAdmin?: boolean;
        redirectTo?: string;
      }>(res);
      if (!res.ok || (!data.user && !data.isAdmin)) {
        throw new Error(data.error || "Invalid email or password");
      }
      const nextUser = data.user ?? null;
      const nextIsAdmin = Boolean(data.isAdmin);
      setUser(nextUser);
      setIsAdmin(nextIsAdmin);
      router.refresh();
      return { user: nextUser, isAdmin: nextIsAdmin, redirectTo: data.redirectTo };
    },
    [router]
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await parseJson<{ user?: AuthUser }>(res);
      if (!res.ok || !data.user) {
        throw new Error(data.error || "Could not create account");
      }
      setUser(data.user);
      setIsAdmin(false);
      router.refresh();
      return data.user;
    },
    [router]
  );

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    setUser(null);
    setIsAdmin(false);
    router.refresh();
  }, [router]);

  return (
    <AuthContext.Provider
      value={{ user, isAdmin, loading, refreshUser, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
