import fs from "fs";
import path from "path";
import { pathToFileURL } from "url";
import type { Express, RequestHandler } from "express";
import { sendWebResponse, toWebRequest, type RouteModule } from "./web-request";

const HTTP_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;

function filePathToExpressPath(relativePosix: string): string {
  // e.g. products/[slug]/route.ts -> /api/products/:slug
  const withoutRoute = relativePosix.replace(/\/route\.ts$/, "");
  const segments = withoutRoute.split("/").filter(Boolean);
  const mapped = segments.map((seg) => {
    const m = seg.match(/^\[(.+)\]$/);
    if (m) return `:${m[1]}`;
    return seg;
  });
  return `/api/${mapped.join("/")}`;
}

function collectRouteFiles(dir: string, base = dir): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectRouteFiles(full, base));
    } else if (entry.name === "route.ts") {
      files.push(full);
    }
  }
  return files;
}

export async function registerApiRoutes(app: Express, apiDir: string): Promise<number> {
  const files = collectRouteFiles(apiDir);
  let mounted = 0;

  for (const file of files) {
    const rel = path.relative(apiDir, file).split(path.sep).join("/");
    const expressPath = filePathToExpressPath(rel);
    const mod = (await import(pathToFileURL(file).href)) as RouteModule;

    for (const method of HTTP_METHODS) {
      const handler = mod[method];
      if (!handler) continue;

      const expressHandler: RequestHandler = async (req, res, next) => {
        try {
          const webReq = toWebRequest(req);
          const params = { ...(req.params as Record<string, string>) };
          const webRes = await handler(webReq, { params: Promise.resolve(params) });
          await sendWebResponse(webRes, res);
        } catch (err) {
          next(err);
        }
      };

      const verb = method.toLowerCase() as "get" | "post" | "put" | "patch" | "delete";
      app[verb](expressPath, expressHandler);
      mounted += 1;
    }
  }

  return mounted;
}
