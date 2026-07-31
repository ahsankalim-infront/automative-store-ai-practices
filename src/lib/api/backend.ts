/** Express backend base URL (server-side and optional public). */
import { DEFAULT_BACKEND_URL } from "./constants";

export function getBackendUrl(): string {
  let url = (
    process.env.BACKEND_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    DEFAULT_BACKEND_URL
  ).replace(/\/$/, "");

  // Production API forces HTTPS — plain http returns 301 and breaks POST login via the proxy
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "http:" && /shahzadposhishhouse\.com$/i.test(parsed.hostname)) {
      parsed.protocol = "https:";
      url = parsed.toString().replace(/\/$/, "");
    }
  } catch {
    // keep original
  }

  return url;
}

export interface BackendApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

type BackendFetchInit = RequestInit & {
  /** Next.js fetch cache revalidate seconds; false = no store */
  revalidate?: number | false;
  tags?: string[];
};

/**
 * Call the Express backend `/api/*` from Next.js server components / route handlers.
 */
export async function backendFetch<T>(
  path: string,
  init: BackendFetchInit = {}
): Promise<T> {
  const { revalidate = 60, tags, headers, ...rest } = init;
  const apiPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${getBackendUrl()}/api${apiPath}`;
  const method = (rest.method || "GET").toUpperCase();

  const reqHeaders: Record<string, string> = {
    ...(headers as Record<string, string>),
  };
  // Avoid forcing JSON content-type on GETs / FormData
  if (
    method !== "GET" &&
    method !== "HEAD" &&
    rest.body != null &&
    !(typeof FormData !== "undefined" && rest.body instanceof FormData) &&
    !reqHeaders["Content-Type"] &&
    !reqHeaders["content-type"]
  ) {
    reqHeaders["Content-Type"] = "application/json";
  }

  let res: Response;
  try {
    res = await fetch(url, {
      ...rest,
      headers: reqHeaders,
      next:
        revalidate === false
          ? { revalidate: 0, tags }
          : { revalidate, tags },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Network error";
    throw new Error(`Backend unreachable (${getBackendUrl()}): ${message}`);
  }

  let json: BackendApiResponse<T>;
  try {
    json = (await res.json()) as BackendApiResponse<T>;
  } catch {
    throw new Error(`Backend returned non-JSON for ${apiPath} (HTTP ${res.status})`);
  }

  if (!res.ok || !json.success) {
    throw new Error(json.error || `Backend error ${res.status} for ${apiPath}`);
  }
  return json.data as T;
}

/** Soft-fail variant for RSC — returns null on error. */
export async function backendFetchOrNull<T>(
  path: string,
  init: BackendFetchInit = {}
): Promise<T | null> {
  try {
    return await backendFetch<T>(path, init);
  } catch {
    return null;
  }
}
