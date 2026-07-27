/**
 * Role-permission persistence lives on the Express backend.
 * Next.js UI loads/saves via `/api/admin/role-permissions` (proxied).
 * This module only re-exports shared defaults/helpers for the admin UI.
 */
export type { AdminPortalRole, RolePermissionsConfig } from "@/lib/admin/role-permissions-defaults";
export {
  DEFAULT_ROLE_PERMISSIONS,
  canAccessAdminPath,
  firstAllowedAdminPath,
  getPermissionsForRole,
} from "@/lib/admin/role-permissions-defaults";

export const RESOURCE_PERMISSION_MAP: Record<string, string> = {
  categories: "/admin/categories",
  brands: "/admin/brands",
  products: "/admin/products",
  orders: "/admin/orders",
  customers: "/admin/customers",
  reviews: "/admin/reviews",
  services: "/admin/services",
  bookings: "/admin/bookings",
  contactMessages: "/admin/contact-messages",
  coupons: "/admin/coupons",
  banners: "/admin/banners",
  bundleOffers: "/admin/bundle-offers",
  aboutTeam: "/admin/about-content",
  aboutMilestones: "/admin/about-content",
  heroSlides: "/admin/hero-slides",
  promotionPopups: "/admin/promotions",
  blogs: "/admin/blogs",
  vehicles: "/admin/vehicles",
  stores: "/admin/stores",
  users: "/admin/users",
};

export function permissionHrefForApiPath(pathname: string): string | null {
  // Kept for type compatibility; fine-grained checks run on Express.
  void pathname;
  return null;
}

export async function roleCanAccessPath(
  _role: string,
  _href: string
): Promise<boolean> {
  return true;
}

export async function roleCanAccessResource(
  _role: string,
  _resource: string
): Promise<boolean> {
  return true;
}
