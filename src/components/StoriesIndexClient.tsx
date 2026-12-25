"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen, Clock } from "lucide-react";
import type { FounderStory, MakerProfile, StoryCategory } from "@/types/profile";
import { useI18n } from "@/lib/i18n/context";
import { cn, formatMrr } from "@/lib/utils";
import { SpotlightCard } from "@/components/SpotlightCard";

interface StoryEntry {
  maker: MakerProfile;
  story: FounderStory;
}

const CATEGORIES: StoryCategory[] = [
  "solo_millionaire",
  "ai_pivot",
  "ship_fast",
  "seo_growth",
  "micro_saas_exit",
];

export function StoriesIndexClient({ entries }: { entries: StoryEntry[] }) {
  const { locale, dict, tText } = useI18n();
  const [selectedCategory, setSelectedCategory] = useState<
    StoryCategory | "all"
  >("all");

  const filtered = useMemo(() => {
    if (selectedCategory === "all") return entries;
    return entries.filter((e) => e.story.category === selectedCategory);
  }, [entries, selectedCategory]);

  return (
    <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <BookOpen className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>
              {locale === "zh"
                ? "独立开发者实战故事库"
                : "Indie Hacker Learning Library"}
            </span>
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl dark:text-white">
            {dict.stories.title}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
            {dict.stories.subtitle}
          </p>
        </div>

        <Link
          href="/submit"
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 text-xs font-semibold text-zinc-800 shadow-xs transition-colors hover:border-emerald-500/40 hover:text-emerald-600 dark:border-white/15 dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:border-emerald-500/40 dark:hover:text-emerald-300"
        >
          <span>{locale === "zh" ? "推荐独立开发者 / 投稿" : "Nominate a Maker"}</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Category Filter */}
      <div className="mt-8 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedCategory("all")}
          className={cn(
            "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all",
            selectedCategory === "all"
              ? "bg-zinc-950 text-white dark:bg-emerald-400 dark:text-zinc-950 dark:shadow-[0_0_16px_rgba(52,211,153,0.3)]"
              : "border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-950 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-400 dark:hover:border-white/20 dark:hover:text-white"
          )}
        >
          {dict.stories.allCategories}
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all",
              selectedCategory === cat
                ? "bg-zinc-950 text-white dark:bg-emerald-400 dark:text-zinc-950 dark:shadow-[0_0_16px_rgba(52,211,153,0.3)]"
                : "border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-950 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-400 dark:hover:border-white/20 dark:hover:text-white"
            )}
          >
            {dict.stories.categories[cat]}
          </button>
        ))}
      </div>

      {/* Stories Grid */}
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {filtered.map(({ maker, story }) => (
          <SpotlightCard key={story.slug} className="p-6">
            <article className="flex h-full flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    {dict.stories.categories[story.category]}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-zinc-500">
                    <Clock className="h-3.5 w-3.5" />
                    {story.readTimeMinutes} {dict.stories.readMin}
                  </span>
                </div>

                <Link
                  href={`/stories/${story.slug}`}
                  className="group mt-3.5 block"
                >
                  <h2 className="text-xl font-bold leading-snug text-zinc-950 transition-colors group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-300">
                    {tText(story.headline)}
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {tText(story.summary)}
                  </p>
                </Link>

                {/* Key Metrics Row */}
                <div className="mt-5 grid grid-cols-3 gap-2.5 rounded-2xl border border-zinc-200/80 bg-zinc-50/90 p-3.5 dark:border-white/[0.07] dark:bg-black/40">
                  {story.keyMetrics.map((m, idx) => (
                    <div key={idx} className="min-w-0">
                      <div className="truncate text-[11px] font-medium text-zinc-500">
                        {tText(m.label)}
                      </div>
                      <div
                        title={m.value}
                        className="mt-0.5 line-clamp-2 font-sans text-xs font-bold leading-snug tabular-nums text-zinc-950 dark:text-white"
                      >
                        {m.value}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-4 dark:border-white/[0.08]">
                <Link
                  href={`/${maker.username}`}
                  className="flex items-center gap-2.5 hover:opacity-80"
                >
                  <div
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br text-xs font-bold text-white",
                      maker.avatarGradient
                    )}
                  >
                    {maker.avatarInitials}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                      {maker.name}
                    </div>
                    <div className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                      {formatMrr(maker.totalMrr)}/mo · {dict.stories.viewCv}
                    </div>
                  </div>
                </Link>

                <Link
                  href={`/stories/${story.slug}`}
                  aria-label={tText(story.headline)}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-600 transition-colors hover:border-emerald-500 hover:bg-emerald-500 hover:text-white dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:border-emerald-400 dark:hover:bg-emerald-400 dark:hover:text-zinc-950"
                >
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            </article>
          </SpotlightCard>
        ))}
      </div>

      {/* Bottom Beginner CTA */}
      <div className="mt-14 flex flex-col items-start justify-between gap-4 rounded-3xl border border-emerald-500/25 bg-gradient-to-r from-emerald-50/90 via-white to-cyan-50/60 p-8 text-zinc-950 sm:flex-row sm:items-center dark:from-[#0D1613] dark:via-[#0B1112] dark:to-[#0B0E14] dark:text-white">
        <div>
          <h3 className="text-xl font-bold">{dict.stories.buildYoursTitle}</h3>
          <p className="mt-1.5 max-w-xl text-sm text-zinc-600 dark:text-zinc-400">
            {dict.stories.buildYoursDesc}
          </p>
        </div>
        <Link
          href="/dashboard"
          className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-zinc-950 px-5 text-sm font-bold text-white transition-colors hover:bg-zinc-800 dark:bg-emerald-400 dark:text-zinc-950 dark:hover:bg-emerald-300"
        >
          <span>{dict.hero.claimBtn}</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
