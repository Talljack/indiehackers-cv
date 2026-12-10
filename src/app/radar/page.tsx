import type { Metadata } from "next";
import { getDailyRadarFeed } from "@/lib/radar";
import { RadarClient } from "@/components/RadarClient";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Daily Indie Radar",
  description:
    "Auto-synced daily indie hacker launches & MRR signals from Hacker News, Product Hunt, V2EX, Reddit, and GitHub.",
};

export default async function RadarPage() {
  const feed = await getDailyRadarFeed();
  return <RadarClient feed={feed} />;
}
