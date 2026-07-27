import { backendFetch } from "@/lib/api/backend";
import {
  DEFAULT_ABOUT_JOURNEY_SECTION,
  DEFAULT_ABOUT_LEADERSHIP_SECTION,
  DEFAULT_ABOUT_TEAM,
  DEFAULT_ABOUT_MILESTONES,
} from "./defaults";
import type { AboutPageContent } from "@/types";

export async function getAboutPageContent(): Promise<AboutPageContent> {
  try {
    return await backendFetch<AboutPageContent>("/about-content", {
      tags: ["about-content"],
    });
  } catch {
    return {
      journeySection: DEFAULT_ABOUT_JOURNEY_SECTION,
      leadershipSection: DEFAULT_ABOUT_LEADERSHIP_SECTION,
      team: DEFAULT_ABOUT_TEAM,
      milestones: DEFAULT_ABOUT_MILESTONES,
    };
  }
}

export {
  getAboutJourneySection,
  getAboutLeadershipSection,
  updateAboutJourneySection,
  updateAboutLeadershipSection,
} from "./config";

export {
  DEFAULT_ABOUT_JOURNEY_SECTION,
  DEFAULT_ABOUT_LEADERSHIP_SECTION,
  DEFAULT_ABOUT_TEAM,
  DEFAULT_ABOUT_MILESTONES,
} from "./defaults";
