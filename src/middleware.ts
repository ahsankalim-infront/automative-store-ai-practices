import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth/jwt";

const AUTH_PAGES = ["/auth/login", "/auth/register"];
const ADMIN_ROLES = ["admin", "manager", "staff"];

function isAdminRole(role: string) {
  return ADMIN_ROLES.includes(role);
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const token =
    request.cookies.get("auth_token")?.value ||
    request.headers.get("authorization")?.replace("Bearer ", "");

  const payload = token ? await verifyToken(token) : null;
  const isAdmin = payload ? isAdminRole(payload.role) : false;

  if (AUTH_PAGES.includes(pathname) && payload) {
    return NextResponse.redirect(new URL(isAdmin ? "/admin" : "/dashboard", request.url));
  }

  const isDashboardRoute = pathname.startsWith("/dashboard");

  if (isDashboardRoute && isAdmin) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  if (!isDashboardRoute) {
    return NextResponse.next();
  }

  if (!payload) {
    return NextResponse.redirect(new URL("/auth/login", request.url));
  }

  return NextResponse.next();
}

/** Admin routes are not gated here — login page redirects after API success. */
export const config = {
  matcher: ["/dashboard/:path*", "/auth/login", "/auth/register"],
};
