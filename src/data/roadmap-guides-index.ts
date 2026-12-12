import {
  ROADMAP_GUIDES_PART_1,
  type RoadmapGuide,
} from "@/data/roadmap-guides";
import { ROADMAP_GUIDES_PART_2 } from "@/data/roadmap-guides-part2";
import { ROADMAP_GUIDES_PART_3 } from "@/data/roadmap-guides-part3";
import { ROADMAP_GUIDES_PART_4 } from "@/data/roadmap-guides-part4";

export type { RoadmapGuide };

const TASK_ORDER = [
  "val-1",
  "val-2",
  "val-3",
  "val-4",
  "bld-1",
  "bld-2",
  "bld-3",
  "bld-4",
  "mon-1",
  "mon-2",
  "mon-3",
  "mon-4",
  "ln-1",
  "ln-2",
  "ln-3",
  "ln-4",
  "gr-1",
  "gr-2",
  "gr-3",
  "gr-4",
  "sc-1",
  "sc-2",
  "sc-3",
  "sc-4",
] as const;

const ALL_UNORDERED: RoadmapGuide[] = [
  ...ROADMAP_GUIDES_PART_1,
  ...ROADMAP_GUIDES_PART_2,
  ...ROADMAP_GUIDES_PART_3,
  ...ROADMAP_GUIDES_PART_4,
];

export const ROADMAP_GUIDES: RoadmapGuide[] = [...ALL_UNORDERED].sort((a, b) => {
  const idxA = TASK_ORDER.indexOf(
    (a.taskIds[0] || "") as (typeof TASK_ORDER)[number]
  );
  const idxB = TASK_ORDER.indexOf(
    (b.taskIds[0] || "") as (typeof TASK_ORDER)[number]
  );
  return (idxA === -1 ? 999 : idxA) - (idxB === -1 ? 999 : idxB);
});

export function getRoadmapGuideBySlug(slug: string): RoadmapGuide | null {
  return ROADMAP_GUIDES.find((g) => g.slug === slug) ?? null;
}

export function getGuideSlugForTask(taskId: string): string {
  const found = ROADMAP_GUIDES.find((g) => g.taskIds.includes(taskId));
  return found ? found.slug : ROADMAP_GUIDES[0].slug;
}
