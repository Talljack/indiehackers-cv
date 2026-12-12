import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getMergedStories,
  getMergedStoryBySlug,
  getViewerPlan,
} from "@/lib/stories";
import { StoryDetailClient } from "@/components/StoryDetailClient";

export const revalidate = 60;

const FREE_SAMPLE_SLUGS = new Set([
  "pieter-levels-12-startups-to-200k-mrr",
  "marc-lou-shipfast-micro-products",
  "nevo-david-postiz-open-source-ai-agent-mrr",
  "yasser-elsaid-chatbase-student-to-4m-arr",
  "plausible-open-source-david-vs-goliath",
]);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const entry = await getMergedStoryBySlug(slug);
  if (!entry) {
    return { title: "Story Not Found" };
  }
  const ogParams = new URLSearchParams({
    title: entry.story.headline.en,
    maker: entry.maker.name,
    username: entry.maker.username,
    category: entry.story.category,
    mrr: String(entry.maker.totalMrr || 0),
  });
  const ogUrl = `/api/og/story?${ogParams.toString()}`;

  return {
    title: entry.story.headline.en,
    description: entry.story.summary.en,
    openGraph: {
      title: entry.story.headline.en,
      description: entry.story.summary.en,
      type: "article",
      images: [
        {
          url: ogUrl,
          width: 1200,
          height: 630,
          alt: entry.story.headline.en,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: entry.story.headline.en,
      description: entry.story.summary.en,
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
  const [entry, viewerPlan, allStories] = await Promise.all([
    getMergedStoryBySlug(slug),
    getViewerPlan(),
    getMergedStories(),
  ]);

  if (!entry) {
    notFound();
  }

  const isFreeSample =
    FREE_SAMPLE_SLUGS.has(slug) ||
    allStories.slice(0, 3).some((s) => s.story.slug === slug);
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
