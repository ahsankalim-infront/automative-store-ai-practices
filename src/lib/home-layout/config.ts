import { cache } from "react";
import { backendFetch } from "@/lib/api/backend";
import {
  DEFAULT_HOME_LAYOUT,
  resolveActiveSections,
} from "./defaults";
import type { HomeLayoutConfig, HomeSectionKey } from "./types";

/** Homepage layout — loaded from Express backend. */
export const getHomeLayout = cache(async (): Promise<HomeLayoutConfig> => {
  try {
    return await backendFetch<HomeLayoutConfig>("/home-layout", {
      tags: ["home-layout"],
    });
  } catch {
    return DEFAULT_HOME_LAYOUT;
  }
});

export async function getHomeSectionOrder(viewport: "desktop" | "mobile"): Promise<HomeSectionKey[]> {
  const config = await getHomeLayout();
  const list = viewport === "mobile" ? config.mobile : config.desktop;
  return resolveActiveSections(list);
}

/** Writes go through Express `/api/admin/home-layout`. */
export async function updateHomeLayout(): Promise<HomeLayoutConfig> {
  throw new Error("updateHomeLayout must be called via the Express backend API");
}
