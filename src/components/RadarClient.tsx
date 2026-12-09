"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Flame,
  MessageSquare,
  Radio,
  Search,
  Sparkles,
} from "lucide-react";
import type { DailyRadarFeed } from "@/lib/radar";
import { useI18n } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";
import { SpotlightCard } from "@/components/SpotlightCard";

export function RadarClient({ feed }: { feed: DailyRadarFeed }) {
  const { locale } = useI18n();
  const [sourceFilter, setSourceFilter] = useState<string>("all");
  const [query, setQuery] = useState("");

  const sources = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of feed.items) {
      map.set(item.sourceLabel, (map.get(item.sourceLabel) || 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [feed.items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return feed.items.filter((item) => {
      if (sourceFilter !== "all" && item.sourceLabel !== sourceFilter) {
        return false;
      }
      if (!q) return true;
      return `${item.title} ${item.summary} ${item.author} ${item.sourceLabel}`
        .toLowerCase()
        .includes(q);
    });
  }, [feed.items, sourceFilter, query]);

  const updatedLabel = useMemo(() => {
    try {
      return new Date(feed.updatedAt).toLocaleString(
        locale === "zh" ? "zh-CN" : "en-US",
        { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }
      );
    } catch {
      return feed.updatedAt;
    }
  }, [feed.updatedAt, locale]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <Radio className="h-3.5 w-3.5 animate-pulse text-emerald-500 dark:text-emerald-400" />
            <span>
              {locale === "zh"
                ? "GitHub Actions 每日自动同步"
                : "Auto-Synced Daily via GitHub Actions"}
            </span>
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl dark:text-white">
            {locale === "zh"
              ? "全球独立开发者每日雷达"
              : "Daily Indie Hacker Radar"}
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-zinc-400">
            {locale === "zh"
              ? "每天定时自动拉取 Hacker News (Show HN)、Product Hunt、V2EX 分享创造、Reddit、GitHub 及 RSS 订阅源的最新独立产品发布与营收信号。"
              : "Automated daily intelligence pulled from Hacker News (Show HN), Product Hunt, V2EX Create, Reddit, GitHub Rising, and custom RSS feeds."}
          </p>
        </div>

        <div className="flex flex-col items-start gap-2 sm:items-end">
          <div className="font-mono text-xs text-zinc-500">
            {locale === "zh" ? "最近同步：" : "Last synced: "}
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              {updatedLabel}
            </span>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                locale === "zh" ? "搜索今日新品或关键词..." : "Filter launches..."
              }
              className="h-9 w-full rounded-xl border border-zinc-200 bg-white pl-9 pr-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500/50 focus:outline-none dark:border-white/10 dark:bg-[#0C0C10] dark:text-zinc-100"
            />
          </div>
        </div>
      </div>

      {/* Source Filter Pills */}
      <div className="mt-7 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSourceFilter("all")}
          className={cn(
            "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all",
            sourceFilter === "all"
              ? "bg-zinc-950 text-white dark:bg-emerald-400 dark:text-zinc-950"
              : "border border-zinc-200 bg-white text-zinc-600 hover:text-zinc-950 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-400 dark:hover:text-white"
          )}
        >
          {locale === "zh" ? "全部平台" : "All Sources"} ({feed.items.length})
        </button>
        {sources.map(([label, count]) => (
          <button
            key={label}
            type="button"
            onClick={() => setSourceFilter(label)}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all",
              sourceFilter === label
                ? "bg-zinc-950 text-white dark:bg-emerald-400 dark:text-zinc-950"
                : "border border-zinc-200 bg-white text-zinc-600 hover:text-zinc-950 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-400 dark:hover:text-white"
            )}
          >
            {label} ({count})
          </button>
        ))}
      </div>

      {/* Items Grid */}
      {filtered.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-dashed border-zinc-300 bg-white p-12 text-center text-sm text-zinc-500 dark:border-white/15 dark:bg-[#0B0B0F]">
          {locale === "zh"
            ? "暂无拉取数据，请在终端运行 pnpm research:daily 或等待 GitHub Actions 定时触发。"
            : "No radar items yet. Run `pnpm research:daily` or trigger the GitHub Actions workflow."}
        </div>
      ) : (
        <div className="mt-7 grid gap-4 md:grid-cols-2">
          {filtered.map((item) => (
            <a
              key={item.id}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group block h-full"
            >
              <SpotlightCard className="h-full p-5">
                <div className="flex h-full flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-zinc-700 dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-300">
                          {item.sourceLabel}
                        </span>
                        {item.mrrSignal && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                            <Sparkles className="h-3 w-3" />
                            {item.mrrSignal}
                          </span>
                        )}
                      </div>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-zinc-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-emerald-500 dark:text-zinc-600 dark:group-hover:text-emerald-400" />
                    </div>

                    <h2 className="mt-3 text-base font-bold leading-snug text-zinc-950 transition-colors group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-300">
                      {item.title}
                    </h2>

                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {item.aiTakeaway
                        ? item.aiTakeaway[locale]
                        : item.summary}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3 font-mono text-[11px] text-zinc-500 dark:border-white/[0.07]">
                    <span className="truncate">by @{item.author}</span>
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                        <Flame className="h-3 w-3" />
                        {item.points}
                      </span>
                      {item.comments > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <MessageSquare className="h-3 w-3" />
                          {item.comments}
                        </span>
                      )}
                      <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                        Score {item.score}
                      </span>
                    </div>
                  </div>
                </div>
              </SpotlightCard>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
