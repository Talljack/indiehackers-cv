"use client";

import React from "react";
import Link from "next/link";
import {
  BarChart3,
  ExternalLink,
  Eye,
  Loader2,
  MousePointerClick,
  Share2,
  Sparkles,
} from "lucide-react";
import type { AnalyticsSummary } from "@/lib/analytics";
import { cn } from "@/lib/utils";

interface DashboardAnalyticsTabProps {
  isZh: boolean;
  username: string;
  analytics: AnalyticsSummary | null;
  analyticsLoading: boolean;
  shipModeEnabled: boolean;
  prefsSaving: boolean;
  prefsMsg: string | null;
  onToggleShipMode: (next: boolean) => void;
  onOpenDashboardAgent: () => void;
}

export function DashboardAnalyticsTab({
  isZh,
  username,
  analytics,
  analyticsLoading,
  shipModeEnabled,
  prefsSaving,
  prefsMsg,
  onToggleShipMode,
  onOpenDashboardAgent,
}: DashboardAnalyticsTabProps) {
  const windowDays = analytics?.daily?.length === 30 ? 30 : 7;

  return (
    <div className="mt-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-6">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-emerald-400" />
            <h2 className="text-base font-bold text-white">
              {isZh
                ? `近 ${windowDays} 天主页访客与产品转化 (/${username})`
                : `${windowDays}-Day Profile Analytics (/${username})`}
            </h2>
          </div>
          <p className="mt-1 text-xs text-zinc-400">
            {analytics?.source === "supabase"
              ? isZh
                ? "实时云端统计（Supabase）"
                : "Live cloud analytics (Supabase)"
              : isZh
                ? "本地浏览器实时统计模式 — 打开你的主页并点击产品链接即可看到数据实时增长。"
                : "Local real-time preview mode — open your live CV and click product links to watch metrics update instantly."}
          </p>
        </div>
        <Link
          href={`/${username}`}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
        >
          <span>{isZh ? "打开主页触发统计" : "Visit Live CV"}</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      {analyticsLoading ? (
        <div className="flex h-40 items-center justify-center rounded-3xl border border-white/[0.08] bg-[#0B0B0F]">
          <Loader2 className="h-5 w-5 animate-spin text-emerald-400" />
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-4">
            {[
              {
                label:
                  windowDays === 30
                    ? isZh
                      ? "30 天浏览量"
                      : "30d Views"
                    : isZh
                      ? "7 天浏览量"
                      : "7d Views",
                value: String(analytics?.views7d ?? 0),
                icon: Eye,
                accent: "text-emerald-400",
              },
              {
                label: isZh ? "产品外链点击" : "Product Clicks",
                value: String(analytics?.productClicks7d ?? 0),
                icon: MousePointerClick,
                accent: "text-cyan-400",
              },
              {
                label: isZh ? "产品点击率 (CTR)" : "Click-Through Rate",
                value: `${analytics?.ctr ?? 0}%`,
                icon: BarChart3,
                accent: "text-amber-400",
              },
              {
                label: isZh ? "分享 / 复制次数" : "Share Actions",
                value: String(analytics?.shareClicks7d ?? 0),
                icon: Share2,
                accent: "text-purple-400",
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-white/[0.08] bg-[#0B0B0F] p-5"
              >
                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span>{stat.label}</span>
                  <stat.icon className={cn("h-4 w-4", stat.accent)} />
                </div>
                <div className="mt-2 font-mono text-2xl font-extrabold text-white">
                  {stat.value}
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-5 md:grid-cols-12">
            {/* Daily Activity Bar Chart */}
            <div className="rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-6 md:col-span-7">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  {isZh ? "每日浏览与点击趋势" : "Daily Views & Clicks"}
                </h3>
                <div className="flex items-center gap-3 font-mono text-[10px] text-zinc-400">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-sm bg-emerald-400" />
                    {isZh ? "浏览" : "Views"}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-sm bg-cyan-400" />
                    {isZh ? "点击" : "Clicks"}
                  </span>
                </div>
              </div>

              <div className="mt-5 flex h-36 items-end justify-between gap-1">
                {(analytics?.daily ?? []).map((day, idx, arr) => {
                  const maxVal = Math.max(
                    1,
                    ...arr.map((d) => Math.max(d.views, d.clicks))
                  );
                  const vPct = Math.round((day.views / maxVal) * 100);
                  const cPct = Math.round((day.clicks / maxVal) * 100);
                  const dense = arr.length > 10;
                  const showLabel =
                    !dense ||
                    idx === 0 ||
                    idx === arr.length - 1 ||
                    idx % 5 === 0;
                  return (
                    <div
                      key={day.date}
                      className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5"
                    >
                      <div className="flex h-24 w-full items-end justify-center gap-0.5 sm:gap-1">
                        <div
                          title={`${day.date}: ${day.views} views`}
                          style={{ height: `${Math.max(6, vPct)}%` }}
                          className={cn(
                            "rounded-t-md bg-emerald-400/85 transition-all",
                            dense ? "w-1.5 sm:w-2" : "w-3"
                          )}
                        />
                        <div
                          title={`${day.date}: ${day.clicks} clicks`}
                          style={{ height: `${Math.max(4, cPct)}%` }}
                          className={cn(
                            "rounded-t-md bg-cyan-400/85 transition-all",
                            dense ? "w-1.5 sm:w-2" : "w-3"
                          )}
                        />
                      </div>
                      <span className="h-3.5 whitespace-nowrap font-mono text-[9.5px] text-zinc-500">
                        {showLabel ? day.date : ""}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Top Clicked Products */}
            <div className="rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-6 md:col-span-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                {isZh ? "最受关注的产品链接" : "Top Clicked Products"}
              </h3>
              {analytics && analytics.topProducts.length > 0 ? (
                <div className="mt-4 space-y-2.5">
                  {analytics.topProducts.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5"
                    >
                      <span className="truncate text-xs font-semibold text-zinc-200">
                        {item.label}
                      </span>
                      <span className="font-mono text-xs font-bold text-emerald-400">
                        {item.clicks} {isZh ? "次点击" : "clicks"}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-xs leading-relaxed text-zinc-500">
                  {isZh
                    ? "暂无产品点击记录。去你的公开 CV 页面点一下产品外链，这里会立刻统计出转化排行。"
                    : "No product clicks recorded yet. Visit your live CV and click a product link to see outbound click rankings here."}
                </p>
              )}
            </div>

            {/* Referrer Traffic Attribution */}
            <div className="rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-6 md:col-span-6">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                {isZh
                  ? `流量来源归因（近 ${windowDays} 天）`
                  : `Traffic Sources & Referrers (${windowDays}d)`}
              </h3>
              {analytics &&
              analytics.topReferrers &&
              analytics.topReferrers.length > 0 ? (
                <div className="mt-4 space-y-2.5">
                  {analytics.topReferrers.map((ref) => (
                    <div key={ref.source} className="space-y-1">
                      <div className="flex items-center justify-between font-mono text-xs">
                        <span className="truncate text-zinc-200">
                          {ref.source}
                        </span>
                        <span className="text-emerald-400">
                          {ref.views} ({ref.pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          className="h-full rounded-full bg-emerald-400"
                          style={{ width: `${Math.max(4, ref.pct)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-xs leading-relaxed text-zinc-500">
                  {isZh
                    ? "把主页链接或 SVG 勋章挂到 X / GitHub / 官网后，这里会自动归因统计每个渠道带来的真实浏览量。"
                    : "Share your CV link, GitHub badge, or widget to see channel-by-channel traffic attribution here."}
                </p>
              )}
            </div>

            {/* $0 Ship Mode + Context-Aware AI Agent Drawer */}
            <div className="rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-6 md:col-span-12">
              <div className="flex flex-col justify-between gap-4 border-b border-white/[0.06] pb-4 sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                    {isZh
                      ? "增长驾驶舱 · $0 交付模式 / AI 诊断"
                      : "Growth Controls · $0 Ship Mode & AI Diagnosis"}
                  </h3>
                  <p className="mt-1 text-xs text-zinc-400">
                    {isZh
                      ? "按当前阶段一键切换履历展示重点，或用宽屏 AI Agent 直接诊断本周获客动作。"
                      : "Tailor your CV for $0 shipping mode or run a context-aware AI growth diagnosis."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenDashboardAgent}
                  className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-400 px-4 font-mono text-xs font-bold text-zinc-950 transition-colors hover:bg-emerald-300"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>
                    {isZh
                      ? "AI 诊断本周 3 个获客动作"
                      : "AI Weekly Growth Diagnosis"}
                  </span>
                </button>
              </div>

              <div className="mt-4">
                <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-zinc-100">
                        {isZh
                          ? "🔥 $0 新手交付模式（Ship Mode）"
                          : "🔥 $0 Ship-Streak Mode"}
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
                        {isZh
                          ? "开启后公开 CV 页隐藏 $0 MRR，改为置顶展示连续交付周数与作品集。"
                          : "Hides $0 MRR on your public CV and highlights your shipping streak and portfolio."}
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={shipModeEnabled}
                      disabled={prefsSaving}
                      onChange={(e) => onToggleShipMode(e.target.checked)}
                      aria-label={
                        isZh ? "开启 $0 新手交付模式" : "Enable $0 Ship Mode"
                      }
                      className="h-4 w-4 shrink-0 accent-cyan-400"
                    />
                  </div>
                </div>
              </div>
              {prefsMsg && (
                <div className="mt-2 font-mono text-[11px] text-emerald-400">
                  {prefsMsg}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
