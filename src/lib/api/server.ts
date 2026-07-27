import { backendFetch, backendFetchOrNull } from "@/lib/api/backend";
import type {
  Product,
  Category,
  Brand,
  VehicleMake,
  BlogPost,
  Service,
  Store,
  Banner,
  BundleOffer,
  Review,
  PromotionPopup,
  BundleOffersSectionConfig,
} from "@/types";

/** Server-side fetch helper — calls Express backend `/api/*` */
export async function serverFetch<T>(path: string, revalidate = 60): Promise<T | null> {
  return backendFetchOrNull<T>(path, { revalidate });
}

function toQuery(params?: Record<string, string | undefined>) {
  if (!params) return "";
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value != null && value !== "") qs.set(key, value);
  }
  const s = qs.toString();
  return s ? `?${s}` : "";
}

/** Soft-fail catalog reads so a down backend doesn't crash the whole storefront. */
export async function getProducts(params?: Record<string, string | undefined>) {
  return (
    (await backendFetchOrNull<Product[]>(`/products${toQuery(params)}`, {
      tags: ["products"],
    })) ?? []
  );
}

export async function getProductBySlug(slug: string) {
  return backendFetchOrNull<Product>(`/products/${encodeURIComponent(slug)}`, {
    tags: ["products"],
  });
}

export async function getCategories() {
  return (
    (await backendFetchOrNull<Category[]>("/categories", { tags: ["categories"] })) ?? []
  );
}

export async function getBrands() {
  return (await backendFetchOrNull<Brand[]>("/brands", { tags: ["brands"] })) ?? [];
}

export async function getVehicleMakes() {
  return (
    (await backendFetchOrNull<VehicleMake[]>("/vehicles", { tags: ["vehicles"] })) ?? []
  );
}

export async function getBlogPosts() {
  return (await backendFetchOrNull<BlogPost[]>("/blogs", { tags: ["blogs"] })) ?? [];
}

export async function getBlogBySlug(slug: string) {
  return backendFetchOrNull<BlogPost>(`/blogs/${encodeURIComponent(slug)}`, {
    tags: ["blogs"],
  });
}

export async function getServices() {
  return (await backendFetchOrNull<Service[]>("/services", { tags: ["services"] })) ?? [];
}

export async function getStores() {
  return (await backendFetchOrNull<Store[]>("/stores", { tags: ["stores"] })) ?? [];
}

export async function getBanners(position?: string) {
  const qs = position ? `?position=${encodeURIComponent(position)}` : "";
  return (
    (await backendFetchOrNull<Banner[]>(`/banners${qs}`, { tags: ["banners"] })) ?? []
  );
}

export async function getBundleOffers() {
  const data = await backendFetchOrNull<{
    offers: BundleOffer[];
    section: BundleOffersSectionConfig;
  }>("/bundle-offers", { tags: ["bundle-offers"] });
  return data?.offers ?? [];
}

export async function getReviews(productId?: string) {
  const qs = productId ? `?productId=${encodeURIComponent(productId)}` : "";
  return (
    (await backendFetchOrNull<Review[]>(`/reviews${qs}`, { tags: ["products"] })) ?? []
  );
}

export async function getPromotionPopup() {
  return backendFetchOrNull<PromotionPopup>("/promotion-popup", {
    tags: ["promotion-popups"],
  });
}

export { getBundleOffersSection } from "@/lib/bundles/config";
export { getHomeBundleOffersData } from "@/lib/bundles";

// Keep a hard-fail helper available for rare cases that need it
export { backendFetch };
