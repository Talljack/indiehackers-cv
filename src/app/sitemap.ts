import type { MetadataRoute } from "next";
import { CURATED_MAKERS } from "@/data/curated-makers";
import { ROADMAP_GUIDES } from "@/data/roadmap-guides-index";
import { getMergedStories } from "@/lib/stories";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://indiehackers.cv"
  ).replace(/\/$/, "");
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/stories`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.95,
    },
    {
      url: `${baseUrl}/launch`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/for-sale`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/submit`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/pricing`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/sponsor`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/dashboard`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.75,
    },
  ];

  const profileRoutes: MetadataRoute.Sitemap = CURATED_MAKERS.map((m) => ({
    url: `${baseUrl}/${m.username}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  const mergedStories = await getMergedStories();
  const storyRoutes: MetadataRoute.Sitemap = mergedStories.map(({ story }) => ({
    url: `${baseUrl}/stories/${story.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.9,
  }));

  const guideRoutes: MetadataRoute.Sitemap = ROADMAP_GUIDES.map((g) => ({
    url: `${baseUrl}/launch/guides/${g.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.9,
  }));

  return [...staticRoutes, ...guideRoutes, ...storyRoutes, ...profileRoutes];
}
