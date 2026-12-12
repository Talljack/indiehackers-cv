import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GuideDetailClient } from "@/components/GuideDetailClient";
import {
  getRoadmapGuideBySlug,
  ROADMAP_GUIDES,
} from "@/data/roadmap-guides-index";

export function generateStaticParams() {
  return ROADMAP_GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const guide = getRoadmapGuideBySlug(slug);
  if (!guide) {
    return { title: "Guide Not Found — indiehackers.cv" };
  }
  return {
    title: `${guide.stageLevel} ${guide.title.zh} | ${guide.title.en}`,
    description: `${guide.subtitle.zh} ${guide.subtitle.en}`,
    openGraph: {
      title: `${guide.stageLevel} · ${guide.title.en}`,
      description: guide.subtitle.en,
      type: "article",
    },
  };
}

export default async function RoadmapGuidePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const idx = ROADMAP_GUIDES.findIndex((g) => g.slug === slug);
  if (idx === -1) notFound();

  const guide = ROADMAP_GUIDES[idx];
  const prev = idx > 0 ? ROADMAP_GUIDES[idx - 1] : null;
  const next = idx < ROADMAP_GUIDES.length - 1 ? ROADMAP_GUIDES[idx + 1] : null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: guide.title.en,
    description: guide.subtitle.en,
    step: guide.sections.map((s, i) => ({
      "@type": "HowToStep",
      position: i + 1,
      name: s.heading.en,
      text: s.body.en,
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <GuideDetailClient
        guide={guide}
        lessonNumber={idx + 1}
        totalLessons={ROADMAP_GUIDES.length}
        prevGuide={
          prev
            ? {
                slug: prev.slug,
                stageLevel: prev.stageLevel,
                titleZh: prev.title.zh,
                titleEn: prev.title.en,
              }
            : null
        }
        nextGuide={
          next
            ? {
                slug: next.slug,
                stageLevel: next.stageLevel,
                titleZh: next.title.zh,
                titleEn: next.title.en,
              }
            : null
        }
      />
    </>
  );
}
