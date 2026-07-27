import { getJsonDataDir } from "@/paths";

export type DataSourceType = "json" | "mysql";

export function getDataSource(): DataSourceType {
  const source = process.env.DATA_SOURCE?.toLowerCase();
  return source === "mysql" ? "mysql" : "json";
}

/** Resolved at call time so production dotenv / APP_ROOT are respected. */
export function getJsonDataDirPath(): string {
  return getJsonDataDir();
}

/** Public site URL — read at call time (after dotenv in production bundle). */
export function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
}

/** @deprecated Prefer getAppUrl() */
export const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const ADMIN_ROLES = ["admin", "manager", "staff"] as const;
