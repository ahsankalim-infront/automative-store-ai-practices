import { backendFetch } from "@/lib/api/backend";
import type { HeroSlide } from "@/types";

export { DEFAULT_HERO_SLIDES, resolveHeroSlideTag } from "./defaults";

export async function getHeroSlides(): Promise<HeroSlide[]> {
  try {
    return await backendFetch<HeroSlide[]>("/hero-slides", { tags: ["hero-slides"] });
  } catch {
    return [];
  }
}
