import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

/**
 * Directory of this module.
 * - Dev (tsx):  .../backend/src
 * - Prod bundle: .../backend/dist
 */
function moduleDirname(): string {
  return path.dirname(fileURLToPath(import.meta.url));
}

/** Express package root (`.../backend`) — uploads live here. */
export function getBackendRoot(): string {
  if (process.env.BACKEND_ROOT) {
    return path.resolve(process.env.BACKEND_ROOT);
  }
  // src/ or dist/ -> backend
  return path.resolve(moduleDirname(), "..");
}

/**
 * Project root that contains `data/json` (and usually `database/`).
 * On cPanel backend-only deploys, set APP_ROOT to the folder that holds `data/json`
 * (often the same as BACKEND_ROOT if you copied data into the backend folder).
 */
export function getAppRoot(): string {
  if (process.env.APP_ROOT) {
    const raw = process.env.APP_ROOT.trim();
    if (path.isAbsolute(raw)) return path.resolve(raw);
    // Relative paths are against the backend package root (not process.cwd())
    return path.resolve(getBackendRoot(), raw);
  }

  const backendRoot = getBackendRoot();
  const parent = path.resolve(backendRoot, "..");

  // Monorepo layout: automotive-store/data/json
  if (fs.existsSync(path.join(parent, "data", "json"))) {
    return parent;
  }
  // Backend-only deploy with data shipped inside backend/
  if (fs.existsSync(path.join(backendRoot, "data", "json"))) {
    return backendRoot;
  }
  return parent;
}

export function getJsonDataDir(): string {
  return path.join(getAppRoot(), "data", "json");
}
