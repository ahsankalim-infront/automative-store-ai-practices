import { backendFetchOrNull } from "@/lib/api/backend";
import type { PromotionPopup } from "@/types";

export { DEFAULT_PROMOTION_POPUPS } from "./defaults";

export async function getPromotionPopup(): Promise<PromotionPopup | null> {
  return backendFetchOrNull<PromotionPopup>("/promotion-popup", {
    tags: ["promotion-popups"],
  });
}
