import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getMergedStoryBySlug,
  getViewerPlan,
} from "@/lib/stories";
import { StoryDetailClient } from "@/components/StoryDetailClient";

export const revalidate = 60;

const FREE_SAMPLE_SLUGS = new Set([
  "pieter-levels-12-startups-to-200k-mrr",
  "marc-lou-shipfast-micro-products",
  "yasser-elsaid-chatbase-student-to-4m-arr",
]);

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
}): Promise<Metadata> {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const entry = await getMergedStoryBySlug(slug);
  if (!entry) {
    return { title: "Story Not Found" };
  }
  const isZh = sp.lang === "zh";
  const headline = isZh
    ? entry.story.headline.zh || entry.story.headline.en
    : entry.story.headline.en;
  const summary = isZh
    ? entry.story.summary.zh || entry.story.summary.en
    : entry.story.summary.en;
  const ogParams = new URLSearchParams({
    title: entry.story.headline.en,
    maker: entry.maker.name,
    username: entry.maker.username,
    category: entry.story.category,
    mrr: String(entry.maker.totalMrr || 0),
  });
  const ogUrl = `/api/og/story?${ogParams.toString()}`;
  const basePath = `/stories/${encodeURIComponent(slug)}`;

  return {
    title: headline,
    description: summary,
    alternates: {
      canonical: isZh ? `${basePath}?lang=zh` : basePath,
      languages: {
        en: basePath,
        "zh-CN": `${basePath}?lang=zh`,
        "x-default": basePath,
      },
    },
    openGraph: {
      title: headline,
      description: summary,
      type: "article",
      locale: isZh ? "zh_CN" : "en_US",
      images: [
        {
          url: ogUrl,
          width: 1200,
          height: 630,
          alt: headline,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: headline,
      description: summary,
      images: [ogUrl],
    },
  };
}

export default async function StoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [entry, viewerPlan] = await Promise.all([
    getMergedStoryBySlug(slug),
    getViewerPlan(),
  ]);

  if (!entry) {
    notFound();
  }

  const isFreeSample = FREE_SAMPLE_SLUGS.has(slug);
  const canReadFull =
    isFreeSample || viewerPlan === "pro" || viewerPlan === "lifetime";

  const safeStory = canReadFull
    ? entry.story
    : {
        ...entry.story,
        growthPlaybook: entry.story.growthPlaybook.map((step, idx) =>
          idx === 0
            ? step
            : {
                en: "Upgrade to Pro to unlock this verified growth playbook step.",
                zh: "升级 Pro 解锁该实战增长步骤与详细打法。",
              }
        ),
        beginnerTakeaways: [],
      };

  return (
    <StoryDetailClient
      maker={entry.maker}
      story={safeStory}
      canReadFull={canReadFull}
      isFreeSample={isFreeSample}
    />
  );
}
