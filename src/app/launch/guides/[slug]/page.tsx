import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GuideDetailClient } from "@/components/GuideDetailClient";
import {
  getRoadmapGuideBySlug,
  ROADMAP_GUIDES,
} from "@/data/roadmap-guides-index";
import { getViewerPlan } from "@/lib/stories";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
}): Promise<Metadata> {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const guide = getRoadmapGuideBySlug(slug);
  if (!guide) {
    return { title: "Guide Not Found" };
  }
  const isZh = sp.lang === "zh";
  const title = isZh
    ? `${guide.stageLevel} ${guide.title.zh}`
    : `${guide.stageLevel} ${guide.title.en}`;
  const description = isZh ? guide.subtitle.zh : guide.subtitle.en;
  const basePath = `/launch/guides/${encodeURIComponent(slug)}`;
  return {
    title,
    description,
    alternates: {
      canonical: isZh ? `${basePath}?lang=zh` : basePath,
      languages: {
        en: basePath,
        "zh-CN": `${basePath}?lang=zh`,
        "x-default": basePath,
      },
    },
    openGraph: {
      title,
      description,
      type: "article",
      locale: isZh ? "zh_CN" : "en_US",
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
  const lessonNumber = idx + 1;
  const viewerPlan = await getViewerPlan();
  const isPro = viewerPlan === "pro" || viewerPlan === "lifetime";
  // Lessons 1–8 (Lv.1–Lv.2) templates are 100% free; Lessons 9–24 (Lv.3–Lv.6) copy-paste templates are Pro-gated server-side
  const templatesLocked = lessonNumber >= 9 && !isPro;
  const safeGuide = templatesLocked
    ? {
        ...guide,
        templates: guide.templates.map((tpl) => {
          const previewLines = tpl.content.split("\n").slice(0, 2).join("\n");
          return {
            ...tpl,
            content: `${previewLines}\n\n# Upgrade to Pro ($5/mo or $39 Lifetime) to unlock the full copy-paste template & code...`,
          };
        }),
      }
    : guide;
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
        guide={safeGuide}
        lessonNumber={lessonNumber}
        totalLessons={ROADMAP_GUIDES.length}
        templatesLocked={templatesLocked}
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
