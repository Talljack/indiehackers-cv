"use client";

import React, { useMemo, useState } from "react";
import {
  Check,
  ChevronDown,
  Code2,
  Copy,
  Download,
  Image as ImageIcon,
  Loader2,
  Share2,
  Sparkles,
} from "lucide-react";
import type { MakerProfile } from "@/types/profile";
import { cn, formatMrr } from "@/lib/utils";

interface DashboardShareTabProps {
  isZh: boolean;
  profile: MakerProfile;
  shipModeEnabled: boolean;
  ogCardUrl: string;
  xCardTitle: string;
  xCardDesc: string;
  openImageLabel: string;
  postToXLabel: string;
  onCopyProfileLink: () => void;
  onPostToX: () => void;
  onMarkShared: () => void;
}

export function DashboardShareTab({
  isZh,
  profile,
  shipModeEnabled,
  ogCardUrl,
  xCardTitle,
  xCardDesc,
  openImageLabel,
  postToXLabel,
  onCopyProfileLink,
  onPostToX,
  onMarkShared,
}: DashboardShareTabProps) {
  const [copiedBadge, setCopiedBadge] = useState(false);
  const [copiedWidget, setCopiedWidget] = useState(false);
  const [copiedJsonApi, setCopiedJsonApi] = useState(false);
  const [widgetTheme, setWidgetTheme] = useState<"dark" | "light">("dark");
  const [widgetPosition, setWidgetPosition] = useState<
    "bottom-right" | "bottom-left"
  >("bottom-right");

  const [milestoneType, setMilestoneType] = useState<
    "first_dollar" | "mrr_milestone" | "new_launch" | "graveyard_lesson"
  >("mrr_milestone");
  const [milestoneMetric, setMilestoneMetric] = useState("$1,200/mo");
  const [milestoneHeadline, setMilestoneHeadline] = useState(() =>
    isZh
      ? "月经常性收入（MRR）突破新里程碑！"
      : "Crossed a new monthly recurring revenue milestone!"
  );
  const [milestoneSubtext, setMilestoneSubtext] = useState(() =>
    isZh
      ? "持续公开构建，每周稳定迭代解决真实痛点的独立产品。"
      : "Building in public, shipping focused micro-SaaS tools every week."
  );
  const [generatingPosts, setGeneratingPosts] = useState(false);
  const [generatedPosts, setGeneratedPosts] = useState<{
    x: string;
    jike: string;
    xhs: string;
    provider?: string;
  } | null>(null);
  const [copiedPlatform, setCopiedPlatform] = useState<string | null>(null);

  const milestoneCardUrl = useMemo(() => {
    const params = new URLSearchParams({
      type: milestoneType,
      username: profile.username || "maker",
      name: profile.name || "Maker",
      metric: milestoneMetric,
      headline: milestoneHeadline,
      subtext: milestoneSubtext,
    });
    return `/api/og/milestone?${params.toString()}`;
  }, [
    milestoneType,
    profile.username,
    profile.name,
    milestoneMetric,
    milestoneHeadline,
    milestoneSubtext,
  ]);

  const handleGenerateMilestonePosts = async () => {
    setGeneratingPosts(true);
    try {
      const res = await fetch("/api/ai/milestone-post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: milestoneType,
          name: profile.name || "Maker",
          username: profile.username || "maker",
          metric: milestoneMetric,
          headline: milestoneHeadline,
          subtext: milestoneSubtext,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setGeneratedPosts(data);
      }
    } catch {
      // ignore
    } finally {
      setGeneratingPosts(false);
    }
  };

  return (
    <div className="mt-6 rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-bold text-white">{xCardTitle}</h2>
          <p className="mt-1 text-xs text-zinc-400">{xCardDesc}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onCopyProfileLink}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 text-xs font-semibold text-zinc-200 hover:bg-white/10"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>{isZh ? "复制主页链接" : "Copy link"}</span>
          </button>
          <a
            href={ogCardUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onMarkShared}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 text-xs font-semibold text-zinc-200 hover:bg-white/10"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            <span>{openImageLabel}</span>
          </a>
          <a
            href={`/api/og/${encodeURIComponent(profile.username || "maker")}?ratio=3x4&lang=${isZh ? "zh" : "en"}`}
            download={`${profile.username || "maker"}-vertical-card.png`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onMarkShared}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{isZh ? "3:4 小红书/即刻竖版" : "3:4 Vertical Card"}</span>
          </a>
          <button
            type="button"
            onClick={onPostToX}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-400 px-4 text-xs font-bold text-zinc-950 hover:bg-emerald-300"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>{postToXLabel}</span>
          </button>
        </div>
      </div>

      <div className="mt-5 overflow-hidden rounded-2xl border border-white/10 bg-black">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={ogCardUrl}
          alt="Dynamic X share card preview"
          className="aspect-[1200/630] w-full object-cover"
        />
      </div>

      <details className="group mt-5 rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3 open:pb-5">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-semibold text-zinc-300 hover:text-white">
          <span>
            {isZh
              ? "进阶：网站徽章 / 浮动挂件 / 里程碑卡片 / JSON API"
              : "Advanced: badge, website widget, milestone cards & JSON API"}
          </span>
          <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
        </summary>

        {/* Live Embeddable SVG Badge */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3.5">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-xs font-semibold text-zinc-300">
              GitHub README / Footer Badge
            </span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/badge/${encodeURIComponent(profile.username || "maker")}`}
              alt="Live SVG badge preview"
              className="h-7"
            />
          </div>
          <button
            type="button"
            onClick={async () => {
              const origin = window.location.origin;
              const u = encodeURIComponent(profile.username || "maker");
              const md = `[![${profile.name} on indiehackers.cv](${origin}/api/badge/${u})](${origin}/${u})`;
              await navigator.clipboard.writeText(md);
              setCopiedBadge(true);
              setTimeout(() => setCopiedBadge(false), 1800);
            }}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 font-mono text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
          >
            {copiedBadge ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <ImageIcon className="h-3.5 w-3.5" />
            )}
            <span>
              {copiedBadge ? "Copied Markdown!" : "Copy README Badge"}
            </span>
          </button>
        </div>

        {/* 1-Line Embeddable Live Proof Website Widget */}
        <div className="mt-5 rounded-2xl border border-cyan-500/25 bg-cyan-500/[0.04] p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-white">
                {isZh
                  ? "1 行代码官网 Live Proof 悬浮挂件"
                  : "1-Line Website Live Proof Widget"}
              </h3>
              <p className="mt-1 text-xs text-zinc-400">
                {isZh
                  ? "贴到你每个 SaaS 产品的官网 HTML 中，展示真实开发者背书并为你的产品矩阵互相导流。"
                  : "Drop one script tag into your SaaS landing page to show verified builder proof and cross-promote your CV."}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={widgetTheme}
                onChange={(e) =>
                  setWidgetTheme(e.target.value as "dark" | "light")
                }
                aria-label="Widget theme"
                className="h-8 rounded-lg border border-white/15 bg-black/60 px-2 font-mono text-[11px] text-zinc-200"
              >
                <option value="dark">Dark</option>
                <option value="light">Light</option>
              </select>
              <select
                value={widgetPosition}
                onChange={(e) =>
                  setWidgetPosition(
                    e.target.value as "bottom-right" | "bottom-left"
                  )
                }
                aria-label="Widget position"
                className="h-8 rounded-lg border border-white/15 bg-black/60 px-2 font-mono text-[11px] text-zinc-200"
              >
                <option value="bottom-right">Bottom Right</option>
                <option value="bottom-left">Bottom Left</option>
              </select>
            </div>
          </div>

          {/* Live Visual Preview of Floating Pill */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/40 p-4">
            <div
              className={cn(
                "inline-flex flex-wrap items-center gap-2 rounded-full border px-3 py-1.5 text-xs shadow-lg",
                widgetTheme === "dark"
                  ? "border-white/15 bg-[#0B0B0F] text-zinc-100"
                  : "border-zinc-200 bg-white text-zinc-900"
              )}
            >
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34D399]" />
              <span>
                Built by <strong>{profile.name}</strong>
              </span>
              {!shipModeEnabled && profile.totalMrr > 0 && (
                <>
                  <span className="opacity-35">·</span>
                  <span className="font-mono font-bold text-emerald-500">
                    {formatMrr(profile.totalMrr)}/mo
                  </span>
                </>
              )}
              <span className="opacity-35">·</span>
              <span className="font-mono text-[11px] opacity-70">
                {
                  profile.products.filter(
                    (p) => !p.hidden && p.status !== "graveyard"
                  ).length
                }{" "}
                shipped
              </span>
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-400">
                indiehackers.cv
              </span>
            </div>

            <button
              type="button"
              onClick={async () => {
                const origin = window.location.origin;
                const u = encodeURIComponent(profile.username || "maker");
                const code = `<script async src="${origin}/api/widget/${u}?theme=${widgetTheme}&position=${widgetPosition}"></script>`;
                await navigator.clipboard.writeText(code);
                setCopiedWidget(true);
                setTimeout(() => setCopiedWidget(false), 1800);
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-cyan-500/35 bg-cyan-500/15 px-3 font-mono text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
            >
              {copiedWidget ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>
                {copiedWidget
                  ? isZh
                    ? "已复制 Script！"
                    : "Copied Script!"
                  : isZh
                    ? "复制 1 行嵌入代码"
                    : "Copy 1-Line Script"}
              </span>
            </button>
          </div>
        </div>

        {/* Milestone Card Studio + AI Build-in-Public Post Generator */}
        <div className="mt-6 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.03] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-white">
                {isZh
                  ? "🎉 里程碑海报工坊 + AI 发帖助手（X / 即刻 / 小红书）"
                  : "🎉 Milestone Card Studio + AI Build-in-Public Writer"}
              </h3>
              <p className="mt-1 text-xs text-zinc-400">
                {isZh
                  ? "每次赚到首笔收入、MRR 破新高或发布新品，30 秒生成庆祝海报与三平台专属文案。"
                  : "Generate a crisp 1200×630 celebration card + native X, Jike, and Xiaohongshu posts in one click."}
              </p>
            </div>
            <a
              href={milestoneCardUrl}
              download={`${profile.username || "maker"}-${milestoneType}.png`}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-semibold text-zinc-200 hover:bg-white/10"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              <span>{isZh ? "下载海报 PNG" : "Download PNG"}</span>
            </a>
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {(
              [
                [
                  "first_dollar",
                  isZh ? "首笔 $1 收入" : "First Dollar",
                  "$1 -> $100",
                  isZh
                    ? "赚到了人生第一笔互联网美金收入！"
                    : "Just made my first internet dollar!",
                ],
                [
                  "mrr_milestone",
                  isZh ? "MRR 新高" : "MRR Milestone",
                  `${formatMrr(profile.totalMrr)}/mo`,
                  isZh
                    ? "月经常性收入（MRR）突破新里程碑！"
                    : "Crossed a new monthly recurring revenue milestone!",
                ],
                [
                  "new_launch",
                  isZh ? "新品上线" : "New Launch",
                  "SHIPPED v1.0",
                  isZh
                    ? `正式发布新产品 ${profile.products[0]?.name || ""}！`
                    : `Just launched ${profile.products[0]?.name || "my new product"} in public!`,
                ],
                [
                  "graveyard_lesson",
                  isZh ? "关停复盘" : "Shipped & Learned",
                  "LESSON LOG",
                  isZh
                    ? "果断关停一个试错项目，复盘 3 条真金白银的教训。"
                    : "Shutting down an experiment & sharing 3 honest lessons.",
                ],
              ] as const
            ).map(([key, label, defaultMetric, defaultHead]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setMilestoneType(key);
                  setMilestoneMetric(defaultMetric);
                  setMilestoneHeadline(defaultHead);
                }}
                className={cn(
                  "rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors",
                  milestoneType === key
                    ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                    : "border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white"
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={milestoneMetric}
              onChange={(e) => setMilestoneMetric(e.target.value)}
              placeholder="$1,000/mo"
              className="h-9 rounded-xl border border-white/10 bg-black/50 px-3 font-mono text-base font-bold text-emerald-300 focus:border-emerald-500/50 focus:outline-none sm:text-xs"
            />
            <input
              type="text"
              value={milestoneHeadline}
              onChange={(e) => setMilestoneHeadline(e.target.value)}
              placeholder={
                isZh
                  ? "里程碑主标题（支持中英文高清海报渲染）"
                  : "Milestone headline"
              }
              className="h-9 rounded-xl border border-white/10 bg-black/50 px-3 text-base text-zinc-100 focus:border-emerald-500/50 focus:outline-none sm:col-span-2 sm:text-xs"
            />
            <input
              type="text"
              value={milestoneSubtext}
              onChange={(e) => setMilestoneSubtext(e.target.value)}
              placeholder={
                isZh ? "补充一句收获或背景" : "Short context or takeaway"
              }
              className="h-9 rounded-xl border border-white/10 bg-black/50 px-3 text-base text-zinc-300 focus:border-emerald-500/50 focus:outline-none sm:col-span-2 sm:text-xs"
            />
            <button
              type="button"
              onClick={handleGenerateMilestonePosts}
              disabled={generatingPosts}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-emerald-400 px-4 text-xs font-bold text-zinc-950 hover:bg-emerald-300 disabled:opacity-50"
            >
              {generatingPosts ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>
                {isZh
                  ? "AI 生成三平台发帖文案"
                  : "Generate X / Jike / XHS Posts"}
              </span>
            </button>
          </div>

          <div className="mt-4 overflow-hidden rounded-2xl border border-white/10 bg-black">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={milestoneCardUrl}
              alt="Milestone card preview"
              className="aspect-[1200/630] w-full object-cover"
            />
          </div>

          {generatedPosts && (
            <div className="mt-4 grid gap-3 md:grid-cols-3">
              {(
                [
                  ["x", "X / Twitter (EN)", generatedPosts.x],
                  ["jike", "即刻 (中文)", generatedPosts.jike],
                  ["xhs", "小红书 (中文)", generatedPosts.xhs],
                ] as const
              ).map(([pid, title, body]) => (
                <div
                  key={pid}
                  className="flex flex-col justify-between rounded-xl border border-white/10 bg-black/50 p-3.5"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] font-bold text-emerald-300">
                        {title}
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(body);
                          setCopiedPlatform(pid);
                          setTimeout(() => setCopiedPlatform(null), 1600);
                        }}
                        aria-label={`Copy ${title} post`}
                        className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-zinc-300 hover:bg-white/10"
                      >
                        {copiedPlatform === pid ? (
                          <Check className="h-3 w-3 text-emerald-400" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        <span>
                          {copiedPlatform === pid ? "Copied" : "Copy"}
                        </span>
                      </button>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-[11px] leading-relaxed text-zinc-300">
                      {body}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Public JSON Resume API for Developers & AI Agents */}
          <div className="mt-5 rounded-2xl border border-white/10 bg-black/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <Code2 className="h-4 w-4 text-emerald-400" />
                <span>
                  {isZh
                    ? "开发者专属：公开 JSON 履历 API（适配个人站 / AI Agent）"
                    : "Developer JSON CV API (For Personal Sites & AI Agents)"}
                </span>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const url = `${window.location.origin}/api/cv/${encodeURIComponent(profile.username || "maker")}`;
                  await navigator.clipboard.writeText(`curl -s ${url}`);
                  setCopiedJsonApi(true);
                  setTimeout(() => setCopiedJsonApi(false), 1800);
                }}
                aria-label="Copy JSON API curl command"
                className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 font-mono text-[11px] font-semibold text-emerald-300 hover:bg-white/10"
              >
                {copiedJsonApi ? (
                  <Check className="h-3 w-3" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                <span>{copiedJsonApi ? "Copied" : "curl"}</span>
              </button>
            </div>
            <pre className="mt-2 overflow-x-auto rounded-xl border border-white/10 bg-black/70 px-3 py-2 font-mono text-[11px] text-emerald-300/90">
              {`curl -s https://indiehackers.cv/api/cv/${profile.username || "maker"}`}
            </pre>
          </div>
        </div>
      </details>
    </div>
  );
}
