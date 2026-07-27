import type { Request as ExpressRequest, Response as ExpressResponse } from "express";
import { getSetCookies } from "../shims/next-server";

export function toWebRequest(req: ExpressRequest): Request {
  const host = req.get("host") || "localhost";
  const protocol = req.protocol || "http";
  const url = `${protocol}://${host}${req.originalUrl}`;

  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value == null) continue;
    if (key === "host") continue;
    if (Array.isArray(value)) {
      for (const v of value) headers.append(key, v);
    } else {
      headers.set(key, value);
    }
  }

  const method = req.method.toUpperCase();
  const init: RequestInit = { method, headers };

  if (method !== "GET" && method !== "HEAD") {
    const contentType = req.headers["content-type"] || "";
    if (contentType.includes("multipart/form-data") && Buffer.isBuffer(req.body)) {
      init.body = new Uint8Array(req.body);
      // duplex required by undici/fetch for streaming bodies in Node
      (init as RequestInit & { duplex?: string }).duplex = "half";
    } else if (Buffer.isBuffer(req.body)) {
      init.body = new Uint8Array(req.body);
      (init as RequestInit & { duplex?: string }).duplex = "half";
    } else if (typeof req.body === "string") {
      init.body = req.body;
    } else if (req.body != null && Object.keys(req.body).length > 0) {
      if (!headers.has("content-type")) {
        headers.set("content-type", "application/json");
      }
      init.body = JSON.stringify(req.body);
    }
  }

  return new Request(url, init);
}

export async function sendWebResponse(webRes: Response, res: ExpressResponse): Promise<void> {
  res.status(webRes.status);

  webRes.headers.forEach((value, key) => {
    if (key.toLowerCase() === "set-cookie") return;
    res.setHeader(key, value);
  });

  for (const cookie of getSetCookies(webRes)) {
    res.append("Set-Cookie", cookie);
  }

  const buf = Buffer.from(await webRes.arrayBuffer());
  res.send(buf);
}

export type RouteContext = {
  params: Promise<Record<string, string>>;
};

export type RouteHandler = (
  request: Request,
  context: RouteContext
) => Promise<Response> | Response;

export type RouteModule = {
  GET?: RouteHandler;
  POST?: RouteHandler;
  PUT?: RouteHandler;
  PATCH?: RouteHandler;
  DELETE?: RouteHandler;
  runtime?: string;
};
