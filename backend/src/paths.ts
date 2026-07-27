import path from "path";
import { fileURLToPath } from "url";

const here = path.dirname(fileURLToPath(import.meta.url));

/** Express package root (`automotive-store/backend`) — uploads live here. */
export function getBackendRoot(): string {
  if (process.env.BACKEND_ROOT) {
    return path.resolve(process.env.BACKEND_ROOT);
  }
  // src/ or dist/ -> backend
  return path.resolve(here, "..");
}

/** Monorepo / project root that contains data/json, database/ (shared with Next). */
export function getAppRoot(): string {
  if (process.env.APP_ROOT) {
    return path.resolve(process.env.APP_ROOT);
  }
  // src/ or dist/ -> backend -> automotive-store
  return path.resolve(here, "..", "..");
}
