"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  DollarSign,
  ExternalLink,
  Lightbulb,
  Quote,
  TrendingUp,
} from "lucide-react";
import type { FounderStory, MakerProfile } from "@/types/profile";
import { useI18n } from "@/lib/i18n/context";
import { cn, formatMrr } from "@/lib/utils";

export function StoryDetailClient({
  maker,
  story,
}: {
  maker: MakerProfile;
  story: FounderStory;
}) {
  const { dict, tText } = useI18n();

  return (
    <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 flex items-center justify-between gap-3">
        <Link
          href="/stories"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{dict.stories.backToStories}</span>
        </Link>

        <Link
          href={`/${maker.username}`}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:border-emerald-500/40 hover:text-white"
        >
          <span>{dict.stories.viewCv}</span>
          <ArrowUpRight className="h-3.5 w-3.5 text-emerald-400" />
        </Link>
      </div>

      {/* Header */}
      <header>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
            {dict.stories.categories[story.category]}
          </span>
          <span className="font-mono text-xs text-zinc-500">
            {story.readTimeMinutes} {dict.stories.readMin}
          </span>
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl sm:leading-tight dark:text-white">
          {tText(story.headline)}
        </h1>

        <p className="mt-4 text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-400">
          {tText(story.summary)}
        </p>

        {/* Founder bar + Key Metrics */}
        <div className="mt-7 grid gap-4 rounded-3xl border border-zinc-200 bg-white p-5 sm:grid-cols-12 sm:items-center dark:border-white/[0.08] dark:bg-[#0B0B0F]">
          <Link
            href={`/${maker.username}`}
            className="flex items-center gap-3.5 sm:col-span-5"
          >
            <div
              className={cn(
                "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-base font-bold text-white",
                maker.avatarGradient
              )}
            >
              {maker.avatarInitials}
            </div>
            <div>
              <div className="font-bold text-zinc-950 dark:text-white">{maker.name}</div>
              <div className="font-mono text-xs text-emerald-600 dark:text-emerald-400/90">
                indiehackers.cv/{maker.username}
              </div>
            </div>
          </Link>

          <div className="grid grid-cols-3 gap-3 border-t border-zinc-100 pt-4 sm:col-span-7 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0 dark:border-white/[0.08]">
            {story.keyMetrics.map((m, i) => (
              <div key={i}>
                <div className="text-[11px] text-zinc-500">{tText(m.label)}</div>
                <div className="mt-0.5 font-mono text-sm font-bold text-zinc-950 sm:text-base dark:text-white">
                  {m.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      </header>

      {/* Quote */}
      <blockquote className="mt-8 rounded-2xl border-l-4 border-emerald-500 bg-emerald-50/70 px-6 py-5 dark:border-emerald-400 dark:bg-emerald-500/[0.08]">
        <div className="flex items-start gap-3">
          <Quote className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <p className="text-base font-medium italic leading-relaxed text-zinc-800 dark:text-emerald-100">
            “{tText(story.featuredQuote)}”
          </p>
        </div>
      </blockquote>

      {/* Section 1: First Dollar */}
      <section className="mt-8 rounded-3xl border border-zinc-200 bg-white p-6 sm:p-8 dark:border-white/[0.08] dark:bg-[#0B0B0F]">
        <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
          <DollarSign className="h-4 w-4" />
          <h2>{dict.stories.howFirstDollar}</h2>
        </div>
        <p className="mt-3 text-base leading-relaxed text-zinc-700 dark:text-zinc-300">
          {tText(story.howFirstDollar)}
        </p>
      </section>

      {/* Section 2: Growth Playbook */}
      <section className="mt-6 rounded-3xl border border-zinc-200 bg-white p-6 sm:p-8 dark:border-white/[0.08] dark:bg-[#0B0B0F]">
        <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-zinc-950 dark:text-white">
          <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <h2>{dict.stories.growthPlaybook}</h2>
        </div>
        <ol className="mt-4 space-y-4">
          {story.growthPlaybook.map((item, idx) => (
            <li key={idx} className="flex items-start gap-3.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zinc-950 font-mono text-xs font-bold text-white dark:bg-emerald-400 dark:text-zinc-950">
                {idx + 1}
              </span>
              <p className="text-sm leading-relaxed text-zinc-700 sm:text-base dark:text-zinc-300">
                {tText(item)}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* Section 3: 3 Takeaways for Beginners */}
      <section className="mt-6 rounded-3xl border border-emerald-200 bg-emerald-50/50 p-6 sm:p-8 dark:border-emerald-500/25 dark:bg-emerald-500/[0.06]">
        <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-emerald-800 dark:text-emerald-300">
          <Lightbulb className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <h2>{dict.stories.beginnerTakeaways}</h2>
        </div>
        <ul className="mt-4 space-y-3">
          {story.beginnerTakeaways.map((tip, idx) => (
            <li key={idx} className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span className="text-sm font-medium leading-relaxed text-zinc-800 sm:text-base dark:text-zinc-200">
                {tText(tip)}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Section 4: Products Built */}
      <section className="mt-6 rounded-3xl border border-zinc-200 bg-white p-6 sm:p-8 dark:border-white/[0.08] dark:bg-[#0B0B0F]">
        <div className="flex items-center justify-between">
          <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-zinc-950 dark:text-white">
            {dict.stories.productsBuilt}
          </h2>
          <Link
            href={`/${maker.username}`}
            className="text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
          >
            {dict.stories.viewCv} →
          </Link>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {maker.products.map((p) => (
            <div
              key={p.id}
              className="rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-4 dark:border-white/[0.08] dark:bg-white/[0.025]"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold text-zinc-950 dark:text-white">
                  <span>{p.icon}</span>
                  <span>{p.name}</span>
                  {p.url && (
                    <a
                      href={p.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={p.name}
                      className="text-zinc-400 hover:text-zinc-900 dark:text-zinc-500 dark:hover:text-white"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
                <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  {p.status === "acquired"
                    ? `${dict.profile.exitedFor} ${p.exitPrice ?? ""}`
                    : p.status === "graveyard"
                      ? "Retired"
                      : `${formatMrr(p.mrr)}/mo`}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                {tText(p.tagline)}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-3xl border border-emerald-500/25 bg-gradient-to-r from-[#0D1613] to-[#0B0E14] p-7 text-white sm:flex-row sm:items-center">
        <div>
          <h3 className="text-lg font-bold">{dict.stories.buildYoursTitle}</h3>
          <p className="mt-1 text-sm text-zinc-400">
            {dict.stories.buildYoursDesc}
          </p>
        </div>
        <Link
          href="/dashboard"
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-400 px-5 text-sm font-bold text-zinc-950 hover:bg-emerald-300"
        >
          <span>{dict.hero.claimBtn}</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}
