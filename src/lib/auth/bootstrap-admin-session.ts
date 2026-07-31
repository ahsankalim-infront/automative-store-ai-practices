"use client";

import { api } from "@/lib/api/client";
import { persistAuthSession } from "@/lib/auth/session";
import { useAuthStore } from "@/store/auth-store";

/**
 * Restore admin session after hard redirect (login → /admin).
 * Uses auth_token localStorage + /api/auth/me (cookie fallback via proxy).
 */
export async function bootstrapAdminSession(): Promise<boolean> {
  const { user, token, setAuth } = useAuthStore.getState();
  if (token && user) return true;

  const storedToken =
    typeof window !== "undefined" ? localStorage.getItem("auth_token") : null;
  if (storedToken) api.setToken(storedToken);

  const res = await api.me();
  if (!res.success || !res.data) return false;

  const sessionToken = storedToken || useAuthStore.getState().token;
  if (!sessionToken) return false;

  setAuth(res.data, sessionToken);
  persistAuthSession(res.data, sessionToken);
  return true;
}
