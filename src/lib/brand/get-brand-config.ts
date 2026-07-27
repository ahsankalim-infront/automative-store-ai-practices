import { cache } from "react";
import { backendFetch } from "@/lib/api/backend";
import { DEFAULT_BRAND } from "./config";
import type { BrandConfig } from "./types";

/** Brand / store settings — loaded from Express `/api/brand`. */
export const getBrandConfig = cache(async (): Promise<BrandConfig> => {
  try {
    return await backendFetch<BrandConfig>("/brand", { tags: ["store-settings"] });
  } catch {
    return DEFAULT_BRAND;
  }
});

export function revalidateStoreSettings(): void {
  // Next cache tags are cleared via /api/admin/cache
}

export { DEFAULT_BRAND as BRAND };
