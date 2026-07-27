import { cache } from "react";
import { backendFetch } from "@/lib/api/backend";
import { DEFAULT_SEO_CONFIG } from "./defaults";
import type { SeoConfig, SeoGlobalSettings, SeoPageEntry, SeoPageKey } from "./types";

/** SEO config — loaded from Express backend. */
export const getSeoConfig = cache(async (): Promise<SeoConfig> => {
  try {
    return await backendFetch<SeoConfig>("/seo", { tags: ["seo"] });
  } catch {
    return DEFAULT_SEO_CONFIG;
  }
});

/** Writes go through Express `/api/admin/seo`. */
export async function updateSeoConfig(_data: {
  global?: Partial<SeoGlobalSettings>;
  pages?: Partial<Record<SeoPageKey, Partial<SeoPageEntry>>>;
}): Promise<SeoConfig> {
  throw new Error("updateSeoConfig must be called via the Express backend API");
}
