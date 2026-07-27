import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import { getAppRoot, getBackendRoot } from "./paths";

const backendRoot = getBackendRoot();
const appRoot = getAppRoot();

// Load env: backend/.env then parent .env.local (Next) as fallback
for (const candidate of [
  path.join(backendRoot, ".env"),
  path.join(appRoot, ".env.local"),
  path.join(appRoot, ".env"),
]) {
  if (fs.existsSync(candidate)) {
    dotenv.config({ path: candidate, override: false });
  }
}

// Ensure APP_ROOT is set for data/upload path helpers
process.env.APP_ROOT = appRoot;

async function main() {
  const { createApp } = await import("./app");

  const port = Number(process.env.PORT || 4000);
  const { app, mounted } = await createApp();

  const server = app.listen(port, () => {
    console.log(`[backend] Express API listening on http://localhost:${port}`);
    console.log(`[backend] Mounted ${mounted} route handlers`);
    console.log(`[backend] DATA_SOURCE=${process.env.DATA_SOURCE || "json"}`);
    console.log(`[backend] APP_ROOT=${appRoot}`);
    console.log(`[backend] BACKEND_ROOT=${backendRoot}`);
    console.log(`[backend] MySQL DB=${process.env.MYSQL_DATABASE || "autozone_store"}`);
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
