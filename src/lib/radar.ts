import fs from "node:fs";
import path from "node:path";

export interface RadarItem {
  id: string;
  source: string;
  sourceLabel: string;
  title: string;
  summary: string;
  author: string;
  url: string;
  discussionUrl: string;
  points: number;
  comments: number;
  mrrSignal: string | null;
  lang: "en" | "zh";
  publishedAt: string;
  score: number;
  aiTakeaway?: { en: string; zh: string };
}

export interface DailyRadarFeed {
  updatedAt: string;
  totalItems: number;
  sourceStats: Record<string, number>;
  items: RadarItem[];
}

export function getDailyRadarFeed(): DailyRadarFeed {
  const filePath = path.join(process.cwd(), "data", "daily-feed.json");
  if (!fs.existsSync(filePath)) {
    return {
      updatedAt: new Date().toISOString(),
      totalItems: 0,
      sourceStats: {},
      items: [],
    };
  }
  try {
    const raw = fs.readFileSync(filePath, "utf8");
    return JSON.parse(raw) as DailyRadarFeed;
  } catch {
    return {
      updatedAt: new Date().toISOString(),
      totalItems: 0,
      sourceStats: {},
      items: [],
    };
  }
}
