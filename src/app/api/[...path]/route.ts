import { NextResponse } from "next/server";
import { getBackendUrl } from "@/lib/api/backend";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Allow large multipart uploads (images/PDFs) through the API proxy. */
export const maxDuration = 60;

type RouteCtx = { params: Promise<{ path: string[] }> };

const AUTH_COOKIE = "auth_token";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function isHttpsRequest(request: Request): boolean {
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0]?.trim() === "https";
  return new URL(request.url).protocol === "https:";
}

function authCookieOptions(request: Request, maxAge: number) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "";
  const forceSecure =
    appUrl.startsWith("https://") || process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: forceSecure || isHttpsRequest(request),
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

/** Auth routes where Express sets auth_token — we re-set it on the Next response. */
function isAuthSessionRoute(segments: string[], method: string): boolean {
  if (method !== "POST") return false;
  if (segments[0] !== "auth") return false;
  // /api/auth/login, /api/auth/register, /api/auth/logout, /api/auth/admin/login
  if (segments[1] === "login" || segments[1] === "register" || segments[1] === "logout") {
    return true;
  }
  if (segments[1] === "admin" && segments[2] === "login") return true;
  return false;
}

function copyUpstreamHeaders(upstream: Response, { skipCookies = false } = {}): Headers {
  const responseHeaders = new Headers();

  upstream.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (lower === "set-cookie" || lower === "transfer-encoding") return;
    responseHeaders.append(key, value);
  });

  if (!skipCookies) {
    const cookies =
      typeof upstream.headers.getSetCookie === "function"
        ? upstream.headers.getSetCookie()
        : [];
    for (const cookie of cookies) {
      responseHeaders.append("set-cookie", cookie);
    }
  }

  return responseHeaders;
}

async function proxy(request: Request, ctx: RouteCtx): Promise<Response> {
  const { path } = await ctx.params;
  const segments = path || [];
  const incoming = new URL(request.url);
  // Prefer https when host is production API — http often 301s and breaks POST with redirect:manual
  let backendBase = getBackendUrl();
  try {
    const u = new URL(backendBase);
    if (u.protocol === "http:" && /shahzadposhishhouse\.com$/i.test(u.hostname)) {
      u.protocol = "https:";
      backendBase = u.toString().replace(/\/$/, "");
    }
  } catch {
    // keep as-is
  }
  const targetUrl = `${backendBase}/api/${segments.join("/")}${incoming.search}`;

  const headers = new Headers();
  request.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (
      lower === "host" ||
      lower === "content-length" ||
      lower === "connection" ||
      lower === "accept-encoding"
    ) {
      return;
    }
    headers.set(key, value);
  });
  // Avoid gzip stream passthrough — it can truncate in the Next proxy on some hosts.
  headers.set("Accept-Encoding", "identity");

  const method = request.method.toUpperCase();
  // Follow redirects for non-auth GETs; auth POSTs use https base so they should not 301
  const init: RequestInit = { method, headers, redirect: "manual" };

  if (method !== "GET" && method !== "HEAD") {
    const buf = await request.arrayBuffer();
    if (buf.byteLength > 0) {
      init.body = buf;
      (init as RequestInit & { duplex?: string }).duplex = "half";
    }
  }

  let upstream: Response;
  try {
    upstream = await fetch(targetUrl, init);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Backend API unreachable";
    return Response.json(
      {
        success: false,
        error: `Backend API error (${getBackendUrl()}): ${message}. Is the Express server running?`,
      },
      { status: 502 }
    );
  }

  // Auth session routes: set httpOnly cookie on the Next.js domain so middleware can see it.
  // Upstream Set-Cookie from Express (different host/port) is often dropped by the browser.
  if (isAuthSessionRoute(segments, method)) {
    let body: { success?: boolean; data?: { token?: string } } = {};
    try {
      body = (await upstream.json()) as typeof body;
    } catch {
      return new Response(null, {
        status: upstream.status,
        headers: copyUpstreamHeaders(upstream),
      });
    }

    const response = NextResponse.json(body, { status: upstream.status });

    const isLogout = segments[1] === "logout";
    if (isLogout) {
      response.cookies.set(AUTH_COOKIE, "", { ...authCookieOptions(request, 0), maxAge: 0 });
    } else if (body.success && body.data?.token) {
      response.cookies.set(
        AUTH_COOKIE,
        body.data.token,
        authCookieOptions(request, COOKIE_MAX_AGE)
      );
    }

    return response;
  }

  const responseHeaders = copyUpstreamHeaders(upstream);
  responseHeaders.delete("content-encoding");
  responseHeaders.delete("content-length");

  const body = await upstream.arrayBuffer();
  return new Response(body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
