"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  type PermissionKey,
  roleHasPermission,
} from "@/lib/auth/permissions";
import type { AuthUser } from "@/lib/auth/types";
import {
  clearAccessToken,
  loginRequest,
  logoutRequest,
  meRequest,
  refreshAccessToken,
} from "@/services/auth/api";

type AuthStatus = "loading" | "authenticated" | "unauthenticated";

interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<boolean>;
  can: (permission: PermissionKey) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const REFRESH_MARGIN_SECONDS = 60;
const DEFAULT_ACCESS_TTL = 900;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<AuthUser | null>(null);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const routerRef = useRef(router);
  routerRef.current = router;

  const planRefreshRef = useRef<(expiresInSeconds: number) => void>(() => {});

  planRefreshRef.current = (expiresInSeconds: number) => {
    if (refreshTimerRef.current) {
      clearTimeout(refreshTimerRef.current);
    }
    const delayMs = Math.max(
      5_000,
      (expiresInSeconds - REFRESH_MARGIN_SECONDS) * 1000,
    );
    refreshTimerRef.current = setTimeout(() => {
      void refreshAccessToken().then(async (token) => {
        if (!token) {
          setUser(null);
          setStatus("unauthenticated");
          routerRef.current.replace("/login");
          return;
        }
        try {
          const me = await meRequest();
          setUser(me);
          planRefreshRef.current(expiresInSeconds);
        } catch {
          setUser(null);
          setStatus("unauthenticated");
          routerRef.current.replace("/login");
        }
      });
    }, delayMs);
  };

  const scheduleRefresh = useCallback((expiresInSeconds: number) => {
    planRefreshRef.current(expiresInSeconds);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadSession() {
      try {
        const token = await refreshAccessToken();
        if (!active) return;
        if (!token) {
          setStatus("unauthenticated");
          return;
        }
        const me = await meRequest();
        if (!active) return;
        setUser(me);
        setStatus("authenticated");
        scheduleRefresh(DEFAULT_ACCESS_TTL);
      } catch {
        if (!active) return;
        clearAccessToken();
        setUser(null);
        setStatus("unauthenticated");
      }
    }

    void loadSession();

    return () => {
      active = false;
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    };
  }, [scheduleRefresh]);

  const login = useCallback(
    async (email: string, password: string) => {
      const session = await loginRequest(email, password);
      setUser(session.user);
      setStatus("authenticated");
      scheduleRefresh(session.expiresIn);
    },
    [scheduleRefresh],
  );

  const logout = useCallback(async () => {
    await logoutRequest();
    setUser(null);
    setStatus("unauthenticated");
    routerRef.current.replace("/login");
  }, []);

  const refreshSession = useCallback(async () => {
    const token = await refreshAccessToken();
    if (!token) {
      setUser(null);
      setStatus("unauthenticated");
      return false;
    }
    const me = await meRequest();
    setUser(me);
    setStatus("authenticated");
    return true;
  }, []);

  const can = useCallback(
    (permission: PermissionKey) => {
      if (!user) return false;
      return roleHasPermission(user.role, permission);
    },
    [user],
  );

  const value = useMemo(
    () => ({
      status,
      user,
      login,
      logout,
      refreshSession,
      can,
    }),
    [status, user, login, logout, refreshSession, can],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth deve ser usado dentro de AuthProvider.");
  }
  return ctx;
}