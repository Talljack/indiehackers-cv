import type { MetadataRoute } from "next";
import { ROADMAP_GUIDES } from "@/data/roadmap-guides-index";
import { getAllMakers } from "@/lib/profiles";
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
  ];

  const [allMakers, mergedStories] = await Promise.all([
    getAllMakers(),
    getMergedStories(),
  ]);

  const profileRoutes: MetadataRoute.Sitemap = allMakers
    .filter(
      (m) =>
        m.isCurated ||
        m.totalMrr > 0 ||
        m.products.some((p) => !p.hidden) ||
        m.githubStats.contributionsLastYear > 0
    )
    .map((m) => {
      const url = `${baseUrl}/${encodeURIComponent(m.username)}`;
      return {
        url,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.85,
        alternates: {
          languages: {
            en: url,
            "zh-CN": `${url}?lang=zh`,
            "x-default": url,
          },
        },
      };
    });

  const storyRoutes: MetadataRoute.Sitemap = mergedStories.map(({ story }) => {
    const url = `${baseUrl}/stories/${story.slug}`;
    return {
      url,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
      alternates: {
        languages: {
          en: url,
          "zh-CN": `${url}?lang=zh`,
          "x-default": url,
        },
      },
    };
  });

  const guideRoutes: MetadataRoute.Sitemap = ROADMAP_GUIDES.map((g) => {
    const url = `${baseUrl}/launch/guides/${g.slug}`;
    return {
      url,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
      alternates: {
        languages: {
          en: url,
          "zh-CN": `${url}?lang=zh`,
          "x-default": url,
        },
      },
    };
  });

  return [
    ...staticRoutes,
    ...guideRoutes,
    ...storyRoutes,
    ...profileRoutes,
  ];
}
