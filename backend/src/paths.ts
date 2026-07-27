import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Express package root (`automotive-store/backend`) — uploads live here. */
export function getBackendRoot(): string {
  if (process.env.BACKEND_ROOT) {
    return path.resolve(process.env.BACKEND_ROOT);
  }
  // backend/src -> backend
  return path.resolve(__dirname, "..");
}

/** Monorepo / project root that contains data/json, database/ (shared with Next). */
export function getAppRoot(): string {
  if (process.env.APP_ROOT) {
    return path.resolve(process.env.APP_ROOT);
  }
  // backend/src -> backend -> automotive-store
  return path.resolve(__dirname, "..", "..");
}
