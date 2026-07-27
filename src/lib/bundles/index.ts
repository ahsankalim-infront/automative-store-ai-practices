import { backendFetch } from "@/lib/api/backend";
import { DEFAULT_BUNDLE_OFFERS_SECTION } from "./defaults";
import type { BundleOffer, BundleOffersSectionConfig } from "@/types";

export async function getHomeBundleOffersData(): Promise<{
  section: BundleOffersSectionConfig;
  offers: BundleOffer[];
}> {
  try {
    return await backendFetch<{ section: BundleOffersSectionConfig; offers: BundleOffer[] }>(
      "/bundle-offers",
      { tags: ["bundle-offers", "bundle-offers-section"] }
    );
  } catch {
    return { section: DEFAULT_BUNDLE_OFFERS_SECTION, offers: [] };
  }
}

export { getBundleOffersSection } from "./config";
export { DEFAULT_BUNDLE_OFFERS_SECTION } from "./defaults";
