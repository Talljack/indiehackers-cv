import type { MetadataRoute } from "next";
import { ROADMAP_GUIDES } from "@/data/roadmap-guides-index";
import { getAllMakers } from "@/lib/profiles";
import { getMergedStories } from "@/lib/stories";
import { slugifyUsername } from "@/lib/utils";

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
  ];

  const [allMakers, mergedStories] = await Promise.all([
    getAllMakers(),
    getMergedStories(),
  ]);

  const profileRoutes: MetadataRoute.Sitemap = allMakers.map((m) => ({
    url: `${baseUrl}/${encodeURIComponent(m.username)}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  const forSaleRoutes: MetadataRoute.Sitemap = allMakers.flatMap((m) =>
    m.products
      .filter((p) => p.forSale && !p.hidden)
      .map((p) => {
        const slug = p.slug || slugifyUsername(p.name) || "product";
        return {
          url: `${baseUrl}/${encodeURIComponent(m.username)}/${encodeURIComponent(slug)}/sale`,
          lastModified: now,
          changeFrequency: "weekly" as const,
          priority: 0.8,
        };
      })
  );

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

  return [
    ...staticRoutes,
    ...guideRoutes,
    ...storyRoutes,
    ...profileRoutes,
    ...forSaleRoutes,
  ];
}
