import { getBackendUrl } from "@/lib/api/backend";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Allow large multipart uploads (images/PDFs) through the API proxy. */
export const maxDuration = 60;

type RouteCtx = { params: Promise<{ path: string[] }> };

function copyUpstreamHeaders(upstream: Response): Headers {
  const responseHeaders = new Headers();

  upstream.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    // set-cookie must be copied via getSetCookie() — forEach can merge/drop cookies
    if (lower === "set-cookie" || lower === "transfer-encoding") return;
    responseHeaders.append(key, value);
  });

  const cookies =
    typeof upstream.headers.getSetCookie === "function"
      ? upstream.headers.getSetCookie()
      : [];
  for (const cookie of cookies) {
    responseHeaders.append("set-cookie", cookie);
  }

  return responseHeaders;
}

async function proxy(request: Request, ctx: RouteCtx): Promise<Response> {
  const { path } = await ctx.params;
  const segments = path || [];
  const incoming = new URL(request.url);
  const targetUrl = `${getBackendUrl()}/api/${segments.join("/")}${incoming.search}`;

  const headers = new Headers();
  request.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    // Let fetch set host / content-length for the upstream request
    if (lower === "host" || lower === "content-length" || lower === "connection") return;
    headers.set(key, value);
  });

  const method = request.method.toUpperCase();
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

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: copyUpstreamHeaders(upstream),
  });
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
