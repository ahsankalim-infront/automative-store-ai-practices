import { cache } from "react";
import { backendFetch } from "@/lib/api/backend";
import { DEFAULT_BUNDLE_OFFERS_SECTION } from "./defaults";
import type { BundleOffer, BundleOffersSectionConfig } from "@/types";

/** Section + offers from Express `/api/bundle-offers`. */
export const getBundleOffersSection = cache(async (): Promise<BundleOffersSectionConfig> => {
  try {
    const data = await backendFetch<{ section: BundleOffersSectionConfig; offers: BundleOffer[] }>(
      "/bundle-offers",
      { tags: ["bundle-offers-section", "bundle-offers"] }
    );
    return data.section;
  } catch {
    return DEFAULT_BUNDLE_OFFERS_SECTION;
  }
});

export function revalidateBundleOffersSectionTag() {
  // cleared via /api/admin/cache
}

/** Writes go through Express `/api/admin/bundle-offers/section`. */
export async function updateBundleOffersSection(
  _data: Partial<BundleOffersSectionConfig>
): Promise<BundleOffersSectionConfig> {
  throw new Error("updateBundleOffersSection must be called via the Express backend API");
}
