import {
  DEFAULT_STORE_THEME_ID,
  isStoreThemeId,
  type StoreThemeId,
} from "@/lib/theme/presets";

/**
 * Local dev override — set STORE_THEME_OVERRIDE in `.env.local` only.
 * Does not write to production DB; production ignores this unless set on server.
 */
export function resolveStoreThemeId(apiThemeId?: string | null): StoreThemeId {
  const override = process.env.STORE_THEME_OVERRIDE?.trim();
  if (override && isStoreThemeId(override)) return override;
  if (apiThemeId && isStoreThemeId(apiThemeId)) return apiThemeId;
  return DEFAULT_STORE_THEME_ID;
}
