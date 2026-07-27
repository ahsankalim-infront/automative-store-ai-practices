import { cache } from "react";
import { backendFetch } from "@/lib/api/backend";
import {
  DEFAULT_ABOUT_JOURNEY_SECTION,
  DEFAULT_ABOUT_LEADERSHIP_SECTION,
} from "./defaults";
import type { AboutPageContent, AboutSectionConfig } from "@/types";

async function loadAboutPage(): Promise<AboutPageContent> {
  return backendFetch<AboutPageContent>("/about-content", {
    tags: ["about-content", "about-journey-section", "about-leadership-section"],
  });
}

export const getAboutJourneySection = cache(async (): Promise<AboutSectionConfig> => {
  try {
    const page = await loadAboutPage();
    return page.journeySection;
  } catch {
    return DEFAULT_ABOUT_JOURNEY_SECTION;
  }
});

export const getAboutLeadershipSection = cache(async (): Promise<AboutSectionConfig> => {
  try {
    const page = await loadAboutPage();
    return page.leadershipSection;
  } catch {
    return DEFAULT_ABOUT_LEADERSHIP_SECTION;
  }
});

export function revalidateAboutJourneySectionTag(): void {}
export function revalidateAboutLeadershipSectionTag(): void {}

export async function updateAboutJourneySection(
  _data: Partial<AboutSectionConfig>
): Promise<AboutSectionConfig> {
  throw new Error("updateAboutJourneySection must be called via the Express backend API");
}

export async function updateAboutLeadershipSection(
  _data: Partial<AboutSectionConfig>
): Promise<AboutSectionConfig> {
  throw new Error("updateAboutLeadershipSection must be called via the Express backend API");
}
