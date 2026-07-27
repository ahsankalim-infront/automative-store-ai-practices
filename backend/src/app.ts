import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import path from "path";
import { fileURLToPath } from "url";
import { registerApiRoutes } from "./adapters/register-routes";
import { getBackendRoot } from "./paths";

const moduleDir = path.dirname(fileURLToPath(import.meta.url));

const MULTIPART_MAX_BYTES = 15 * 1024 * 1024;

function multipartRawBody(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  const ct = req.headers["content-type"] || "";
  if (!ct.includes("multipart/form-data")) {
    next();
    return;
  }
  const chunks: Buffer[] = [];
  let size = 0;
  let aborted = false;

  req.on("data", (chunk: Buffer) => {
    if (aborted) return;
    size += chunk.length;
    if (size > MULTIPART_MAX_BYTES) {
      aborted = true;
      res.status(413).json({ success: false, error: "Upload too large (max 15MB)" });
      req.destroy();
      return;
    }
    chunks.push(chunk);
  });
  req.on("end", () => {
    if (aborted) return;
    req.body = Buffer.concat(chunks);
    next();
  });
  req.on("error", (err) => {
    if (!aborted) next(err);
  });
}

export async function createApp() {
  const app = express();
  const corsOrigin = process.env.CORS_ORIGIN || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  app.use(
    cors({
      origin: corsOrigin.split(",").map((s) => s.trim()),
      credentials: true,
    })
  );
  app.use(cookieParser());
  app.use(multipartRawBody);
  app.use(express.json({ limit: "20mb" }));
  app.use(express.urlencoded({ extended: true, limit: "20mb" }));

  // Serve uploaded media from backend/public/uploads
  const uploadsDir = path.join(getBackendRoot(), "public", "uploads");
  app.use("/uploads", express.static(uploadsDir, { maxAge: "7d", index: false }));
  app.get("/uploads/*", (_req, res) => {
    res.status(404).json({ success: false, error: "File not found" });
  });

  app.get("/health", (_req, res) => {
    res.json({
      success: true,
      data: {
        status: "ok",
        dataSource: process.env.DATA_SOURCE || "json",
        time: new Date().toISOString(),
      },
    });
  });

  const apiDir = path.join(moduleDir, "routes", "api");
  const mounted = await registerApiRoutes(app, apiDir);

  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      console.error("[api error]", err);
      let message = "Internal server error";
      if (err instanceof Error) {
        message = err.message || (err as NodeJS.ErrnoException).code || message;
        if (!err.message && (err as { code?: string }).code === "ECONNREFUSED") {
          message =
            "MySQL connection refused — start MySQL/phpMyAdmin and check MYSQL_* env vars";
        }
      }
      res.status(500).json({ success: false, error: message });
    }
  );

  return { app, mounted };
}
