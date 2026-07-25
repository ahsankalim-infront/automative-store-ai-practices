import { unstable_cache } from "next/cache";
import { getStoreSettings } from "@/lib/data/repositories";
import { DEFAULT_BRAND, storeSettingsToBrand } from "./config";
import { expireTag } from "@/lib/cache/revalidate";

export const getBrandConfig = unstable_cache(
  async () => storeSettingsToBrand(await getStoreSettings()),
  ["store-brand-config"],
  { revalidate: 60, tags: ["store-settings"] }
);

export function revalidateStoreSettings(): void {
  expireTag("store-settings");
}

export { DEFAULT_BRAND as BRAND };
