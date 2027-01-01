"use client";

/* eslint-disable react-hooks/refs, react-hooks/immutability -- timers e callbacks de sessão estáveis via refs. */

import { useQueryClient } from "@tanstack/react-query";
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
  onUnauthorized,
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
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<AuthUser | null>(null);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const routerRef = useRef(router);
  routerRef.current = router;

  const resetSession = useCallback(() => {
    clearAccessToken();
    queryClient.clear();
    setUser(null);
    setStatus("unauthenticated");
  }, [queryClient]);

  const resetSessionRef = useRef(resetSession);
  resetSessionRef.current = resetSession;

  const scheduleRefresh = useCallback((expiresInSeconds: number) => {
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
          resetSessionRef.current();
          routerRef.current.replace("/login");
          return;
        }
        try {
          const me = await meRequest();
          setUser(me);
          scheduleRefresh(expiresInSeconds);
        } catch {
          resetSessionRef.current();
          routerRef.current.replace("/login");
        }
      });
    }, delayMs);
  }, []);

  useEffect(() => {
    onUnauthorized(() => {
      resetSessionRef.current();
      routerRef.current.replace("/login");
    });
    return () => onUnauthorized(null);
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
        resetSessionRef.current();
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
      queryClient.clear();
      setUser(session.user);
      setStatus("authenticated");
      scheduleRefresh(session.expiresIn);
    },
    [queryClient, scheduleRefresh],
  );

  const logout = useCallback(async () => {
    await logoutRequest();
    resetSession();
    routerRef.current.replace("/login");
  }, [resetSession]);

  const refreshSession = useCallback(async () => {
    const token = await refreshAccessToken();
    if (!token) {
      resetSession();
      return false;
    }
    const me = await meRequest();
    setUser(me);
    setStatus("authenticated");
    return true;
  }, [resetSession]);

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
