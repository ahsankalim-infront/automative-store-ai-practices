/** Keys used for auth session persistence in the browser */
export const AUTH_STORAGE_KEYS = ["auth_token", "autozone-auth"] as const;

const AUTH_PERSIST_KEY = "autozone-auth";

/** Sync-write auth to localStorage (zustand persist is async — too slow before redirect). */
export function persistAuthSession(user: unknown, token: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem("auth_token", token);
  localStorage.setItem(
    AUTH_PERSIST_KEY,
    JSON.stringify({ state: { user, token }, version: 0 })
  );
}

/** Remove all auth tokens and persisted auth state from browser storage */
export function clearAuthStorage() {
  if (typeof window === "undefined") return;

  for (const key of AUTH_STORAGE_KEYS) {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  }
}
