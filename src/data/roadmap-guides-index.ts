import {
  ROADMAP_GUIDES_PART_1,
  type RoadmapGuide,
} from "@/data/roadmap-guides";
import { ROADMAP_GUIDES_PART_2 } from "@/data/roadmap-guides-part2";

export type { RoadmapGuide };

export const ROADMAP_GUIDES: RoadmapGuide[] = [
  ...ROADMAP_GUIDES_PART_1,
  ...ROADMAP_GUIDES_PART_2,
];

export function getRoadmapGuideBySlug(slug: string): RoadmapGuide | null {
  return ROADMAP_GUIDES.find((g) => g.slug === slug) ?? null;
}

export function getGuideSlugForTask(taskId: string): string {
  const found = ROADMAP_GUIDES.find((g) => g.taskIds.includes(taskId));
  return found ? found.slug : ROADMAP_GUIDES[0].slug;
}
