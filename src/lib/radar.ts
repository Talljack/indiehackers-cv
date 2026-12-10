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

const DEFAULT_REMOTE_FEED_URL =
  process.env.RADAR_FEED_URL ||
  "https://raw.githubusercontent.com/Talljack/indiehackers-cv/main/data/daily-feed.json";

function readLocalRadarFeed(): DailyRadarFeed {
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

export async function getDailyRadarFeed(): Promise<DailyRadarFeed> {
  const localFeed = readLocalRadarFeed();

  // In production runtime (not offline build), check GitHub raw for fresher daily sync
  // so GitHub Actions daily commits appear within 5 minutes even before a full redeploy.
  if (process.env.NODE_ENV === "production" && DEFAULT_REMOTE_FEED_URL) {
    try {
      const res = await fetch(DEFAULT_REMOTE_FEED_URL, {
        next: { revalidate: 300 },
        signal: AbortSignal.timeout(3500),
      });
      if (res.ok) {
        const remoteFeed = (await res.json()) as DailyRadarFeed;
        if (
          Array.isArray(remoteFeed?.items) &&
          remoteFeed.items.length > 0 &&
          (!localFeed.updatedAt ||
            new Date(remoteFeed.updatedAt).getTime() >=
              new Date(localFeed.updatedAt).getTime())
        ) {
          return remoteFeed;
        }
      }
    } catch {
      // Fallback seamlessly to local bundled JSON
    }
  }

  return localFeed;
}
