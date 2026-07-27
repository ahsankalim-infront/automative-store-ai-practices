import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { getAppRoot, getBackendRoot } from "./paths";

/**
 * Load .env BEFORE resolving APP_ROOT / creating the MySQL pool.
 * Backend root is derived from this file location so cwd does not matter (cPanel-safe).
 */
const thisDir = path.dirname(fileURLToPath(import.meta.url));
const inferredBackendRoot = path.resolve(thisDir, "..");

for (const candidate of [
  path.join(inferredBackendRoot, ".env"),
  path.join(inferredBackendRoot, "..", ".env.local"),
  path.join(inferredBackendRoot, "..", ".env"),
]) {
  if (fs.existsSync(candidate)) {
    dotenv.config({ path: candidate, override: false });
  }
}

// Re-resolve after env is loaded (honours APP_ROOT / BACKEND_ROOT from .env)
const backendRoot = getBackendRoot();
const appRoot = getAppRoot();
process.env.BACKEND_ROOT = backendRoot;
process.env.APP_ROOT = appRoot;

async function main() {
  const { createApp } = await import("./app");
  const { resetStore } = await import("./lib/data/store");

  // Ensure store picks DATA_SOURCE after dotenv (never cache a pre-env instance)
  resetStore();

  const port = Number(process.env.PORT || 4000);
  const { app, mounted } = await createApp();

  const server = app.listen(port, () => {
    console.log(`[backend] Express API listening on http://localhost:${port}`);
    console.log(`[backend] Mounted ${mounted} route handlers`);
    console.log(`[backend] DATA_SOURCE=${process.env.DATA_SOURCE || "json"}`);
    console.log(`[backend] APP_ROOT=${appRoot}`);
    console.log(`[backend] BACKEND_ROOT=${backendRoot}`);
    console.log(`[backend] JSON_DATA=${path.join(appRoot, "data", "json")}`);
    console.log(`[backend] MySQL DB=${process.env.MYSQL_DATABASE || "autozone_store"}`);
    console.log(`[backend] MySQL HOST=${process.env.MYSQL_HOST || "localhost"}:${process.env.MYSQL_PORT || 3306}`);
  });

  server.on("error", (err: NodeJS.ErrnoException) => {
    if (err.code === "EADDRINUSE") {
      console.error(`[backend] Port ${port} is already in use. Stop the other process or set PORT.`);
    } else {
      console.error("[backend] Server failed to start:", err);
    }
    process.exit(1);
  });
}

main().catch((err) => {
  console.error("[backend] Fatal startup error:", err);
  process.exit(1);
});
