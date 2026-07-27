import { revalidatePath, revalidateTag } from "next/cache";

/**
 * Next.js 16: `revalidateTag(tag, "default")` uses stale-while-revalidate and
 * can keep serving old data for up to ~60s. `{ expire: 0 }` expires immediately.
 */
export function expireTag(tag: string) {
  revalidateTag(tag, { expire: 0 });
}

export function expireTags(tags: string[]) {
  for (const tag of tags) expireTag(tag);
}

/** Refresh storefront pages that use ISR / cached RSC payloads. */
export function expireStorefrontPaths() {
  revalidatePath("/", "layout");
  revalidatePath("/products");
  revalidatePath("/admin", "layout");
}
