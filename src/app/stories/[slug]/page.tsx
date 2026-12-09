import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllStories, getStoryBySlug } from "@/data/curated-makers";
import { StoryDetailClient } from "@/components/StoryDetailClient";

export function generateStaticParams() {
  return getAllStories().map(({ story }) => ({ slug: story.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const entry = getStoryBySlug(slug);
  if (!entry) return { title: "Story Not Found" };

  return {
    title: entry.story.headline.en,
    description: entry.story.summary.en,
    openGraph: {
      title: entry.story.headline.en,
      description: entry.story.summary.en,
      images: [`/api/og/${encodeURIComponent(entry.maker.username)}`],
    },
  };
}

export default async function StoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const entry = getStoryBySlug(slug);
  if (!entry) notFound();

  return <StoryDetailClient maker={entry.maker} story={entry.story} />;
}
