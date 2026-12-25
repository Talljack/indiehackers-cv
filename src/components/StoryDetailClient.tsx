"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Crown,
  DollarSign,
  ExternalLink,
  Lightbulb,
  Loader2,
  Lock,
  Quote,
  TrendingUp,
} from "lucide-react";
import type { FounderStory, MakerProfile } from "@/types/profile";
import { useI18n } from "@/lib/i18n/context";
import { NewsletterCard } from "@/components/NewsletterCard";
import { ProductIcon } from "@/components/ProductIcon";
import { cn, formatMrr } from "@/lib/utils";

export function StoryDetailClient({
  maker,
  story,
  canReadFull = true,
  isFreeSample = false,
}: {
  maker: MakerProfile;
  story: FounderStory;
  canReadFull?: boolean;
  isFreeSample?: boolean;
}) {
  const { locale, dict, tText } = useI18n();
  const isZh = locale === "zh";
  const [upgrading, setUpgrading] = useState<string | null>(null);
  const [unlockError, setUnlockError] = useState<string | null>(null);

  const handleQuickUnlock = async (plan: "monthly" | "yearly" | "lifetime") => {
    setUpgrading(plan);
    setUnlockError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const data = await res.json();
      if (res.status === 401) {
        try {
          sessionStorage.setItem("ihcv_pending_checkout", plan);
          localStorage.setItem("ihcv_pending_checkout", plan);
        } catch {
          // ignore
        }
        window.dispatchEvent(new CustomEvent("ihcv:open-auth"));
        setUnlockError(
          isZh
            ? "请先登录后再升级解锁，登录成功后将自动拉起支付页。"
            : "Please sign in first — checkout will resume automatically."
        );
        return;
      }
      if (!res.ok || !data.checkoutUrl) {
        setUnlockError(
          data.error ||
            (isZh ? "暂时无法发起支付，请稍后重试。" : "Unable to start checkout right now.")
        );
        return;
      }
      window.location.href = data.checkoutUrl;
    } catch {
      setUnlockError(
        isZh ? "网络异常，请稍后重试。" : "Network error. Please try again."
      );
    } finally {
      setUpgrading(null);
    }
  };

  React.useEffect(() => {
    const valid = new Set(["monthly", "yearly", "lifetime"]);
    const resume = () => {
      let pending: string | null = null;
      try {
        pending =
          sessionStorage.getItem("ihcv_pending_checkout") ||
          localStorage.getItem("ihcv_pending_checkout");
      } catch {
        pending = null;
      }
      if (pending && valid.has(pending)) {
        try {
          sessionStorage.removeItem("ihcv_pending_checkout");
          localStorage.removeItem("ihcv_pending_checkout");
        } catch {
          // ignore
        }
        void handleQuickUnlock(pending as "monthly" | "yearly" | "lifetime");
      }
    };
    window.addEventListener("ihcv:auth-success", resume);
    return () => window.removeEventListener("ihcv:auth-success", resume);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: story.headline.en,
    description: story.summary.en,
    author: {
      "@type": "Person",
      name: maker.name,
      url: `https://indiehackers.cv/${maker.username}`,
    },
    publisher: {
      "@type": "Organization",
      name: "indiehackers.cv",
      url: "https://indiehackers.cv",
    },
  };

  return (
    <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <div className="mb-8 flex items-center justify-between gap-3">
        <Link
          href="/stories"
          className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{dict.stories.backToStories}</span>
        </Link>

        <Link
          href={`/${maker.username}`}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:border-emerald-500/40 hover:text-zinc-950 dark:border-white/15 dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:text-white"
        >
          <span>{dict.stories.viewCv}</span>
          <ArrowUpRight className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" />
        </Link>
      </div>

      {/* Header */}
      <header>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            {dict.stories.categories[story.category]}
          </span>
          <span className="font-mono text-xs text-zinc-500">
            {story.readTimeMinutes} {dict.stories.readMin}
          </span>
          {isFreeSample && (
            <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-cyan-600 dark:text-cyan-300">
              {isZh ? "免费公开样篇" : "Free Sample"}
            </span>
          )}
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

      {/* Section 2: Growth Playbook (Pro / Lifetime Gate for non-sample deep breakdowns) */}
      <section className="relative mt-6 overflow-hidden rounded-3xl border border-zinc-200 bg-white p-6 sm:p-8 dark:border-white/[0.08] dark:bg-[#0B0B0F]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-zinc-950 dark:text-white">
            <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <h2>{dict.stories.growthPlaybook}</h2>
          </div>
          {!canReadFull && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">
              <Lock className="h-3 w-3" />
              <span>{isZh ? "PRO 深度拆解" : "PRO PLAYBOOK"}</span>
            </span>
          )}
        </div>

        <ol className="mt-4 space-y-4">
          {story.growthPlaybook.map((item, idx) => {
            const locked = !canReadFull && idx > 0;
            return (
              <li
                key={idx}
                className={cn(
                  "flex items-start gap-3.5",
                  locked && "select-none blur-[5px] opacity-55"
                )}
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zinc-950 font-mono text-xs font-bold text-white dark:bg-emerald-400 dark:text-zinc-950">
                  {idx + 1}
                </span>
                <p className="text-sm leading-relaxed text-zinc-700 sm:text-base dark:text-zinc-300">
                  {tText(item)}
                </p>
              </li>
            );
          })}
        </ol>

        {!canReadFull && (
          <div className="mt-6 rounded-2xl border border-amber-500/35 bg-gradient-to-br from-amber-500/[0.10] via-emerald-500/[0.08] to-transparent p-5 text-center">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1 font-mono text-[11px] font-bold text-amber-700 dark:text-amber-300">
              <Crown className="h-3.5 w-3.5" />
              <span>
                {isZh
                  ? "解锁全部 35+ 独立开发者深度拆解 & 赚钱项目数据库"
                  : "Unlock All 35+ Deep Growth Playbooks & Profitable Projects DB"}
              </span>
            </div>
            <p className="mx-auto mt-2 max-w-lg text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
              {isZh
                ? "一次升级，立即查看全部冷启动渠道拆解、可直接照搬的新手动作、无限独立开发 Agent 与自定义域名 CV。"
                : "Unlock full growth playbooks, beginner blueprints, unlimited Indie Agent, and Pro Verified CV in one membership."}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => handleQuickUnlock("lifetime")}
                disabled={upgrading !== null}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-amber-400 px-5 text-xs font-bold text-zinc-950 shadow-[0_0_24px_rgba(245,158,11,0.3)] hover:bg-amber-300 disabled:opacity-50"
              >
                {upgrading === "lifetime" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Crown className="h-3.5 w-3.5" />
                )}
                <span>
                  {isZh ? "早鸟终身解锁全部拆解 · $39" : "Early Bird Lifetime · $39"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickUnlock("yearly")}
                disabled={upgrading !== null}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 text-xs font-bold text-emerald-700 hover:bg-emerald-500/25 disabled:opacity-50 dark:text-emerald-300"
              >
                {upgrading === "yearly" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : null}
                <span>
                  {isZh ? "Pro 年付省 52% · $29/年" : "Pro Yearly (Save 52%) · $29/yr"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickUnlock("monthly")}
                disabled={upgrading !== null}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 text-xs font-medium text-zinc-600 hover:text-zinc-900 disabled:opacity-50 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-400 dark:hover:text-white"
              >
                {upgrading === "monthly" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : null}
                <span>
                  {isZh ? "$5/月" : "$5/mo"}
                </span>
              </button>
            </div>
            {unlockError && (
              <p className="mt-3 text-xs font-medium text-amber-700 dark:text-amber-300">
                {unlockError}
              </p>
            )}
          </div>
        )}
      </section>

      {/* Section 3: 3 Takeaways for Beginners */}
      {canReadFull && (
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
      )}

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
                  <ProductIcon icon={p.icon} name={p.name} url={p.url} size="sm" />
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
                <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  {p.status === "acquired"
                    ? `${dict.profile.exitedFor} ${p.exitPrice ?? ""}`
                    : p.status === "graveyard"
                      ? isZh
                        ? "已停更"
                        : "Retired"
                      : `${formatMrr(p.mrr)}${dict.profile.perMonth}`}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                {tText(p.tagline)}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Weekly Case Study Newsletter Capture */}
      <div className="mt-8">
        <NewsletterCard source={`story:${story.slug}`} compact />
      </div>

      {/* Bottom CTA */}
      <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-3xl border border-emerald-500/25 bg-gradient-to-r from-emerald-50/90 via-white to-cyan-50/60 p-7 text-zinc-950 sm:flex-row sm:items-center dark:from-[#0D1613] dark:via-[#0B1112] dark:to-[#0B0E14] dark:text-white">
        <div>
          <h3 className="text-lg font-bold">{dict.stories.buildYoursTitle}</h3>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            {dict.stories.buildYoursDesc}
          </p>
        </div>
        <Link
          href="/dashboard"
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-zinc-950 px-5 text-sm font-bold text-white hover:bg-zinc-800 dark:bg-emerald-400 dark:text-zinc-950 dark:hover:bg-emerald-300"
        >
          <span>{dict.hero.claimBtn}</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}
