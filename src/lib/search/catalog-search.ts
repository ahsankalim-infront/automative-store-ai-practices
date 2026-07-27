/**
 * Search result types for the storefront.
 * Search execution lives on the Express backend (`GET /api/search`).
 * The browser calls `/api/search` (proxied) — do not import repositories here.
 */

export interface SearchCategoryHit {
  name: string;
  slug: string;
  productCount?: number;
}

export interface SearchBrandHit {
  name: string;
  slug: string;
}

export interface CatalogSearchResult {
  query: string;
  products: import("@/types").Product[];
  categories: SearchCategoryHit[];
  brands: SearchBrandHit[];
  totalProducts: number;
}
