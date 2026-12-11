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
  "pieter-levels-solo-ai-empire",
  "marc-lou-shipfast-20-startups-in-a-year",
  "nevo-david-postiz-open-source-ai-agent-mrr",
  "yasser-elsaid-chatbase-student-to-4m-arr",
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
  return {
    title: entry.story.headline.en,
    description: entry.story.summary.en,
    openGraph: {
      title: entry.story.headline.en,
      description: entry.story.summary.en,
      type: "article",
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

  return (
    <StoryDetailClient
      maker={entry.maker}
      story={entry.story}
      canReadFull={canReadFull}
      isFreeSample={isFreeSample}
    />
  );
}
