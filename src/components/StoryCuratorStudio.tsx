"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Send,
  Sparkles,
} from "lucide-react";
import type { StoryCategory } from "@/types/profile";
import { cn, formatMrr } from "@/lib/utils";

interface CuratedDraft {
  slug: string;
  makerName: string;
  totalMrr: number;
  category: StoryCategory;
  headlineEn: string;
  headlineZh: string;
  summaryEn: string;
  summaryZh: string;
  howFirstDollarEn: string;
  howFirstDollarZh: string;
  growthPlaybook: { en: string; zh: string }[];
  beginnerTakeaways: { en: string; zh: string }[];
  promoXhs: string;
  promoJike: string;
  promoX: string;
}

export function StoryCuratorStudio({
  isZh,
  userEmail,
}: {
  isZh: boolean;
  userEmail: string | null;
}) {
  const [sourceUrl, setSourceUrl] = useState("");
  const [makerName, setMakerName] = useState("");
  const [productName, setProductName] = useState("");
  const [mrrInput, setMrrInput] = useState("5000");
  const [category, setCategory] = useState<StoryCategory>("ship_fast");
  const [rawNotes, setRawNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [publishedUrl, setPublishedUrl] = useState<string | null>(null);
  const [provider, setProvider] = useState<string | null>(null);
  const [draft, setDraft] = useState<CuratedDraft | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const runCurate = async (publish: boolean) => {
    if (publish) setPublishing(true);
    else setLoading(true);
    setError(null);
    setPublishedUrl(null);
    try {
      const res = await fetch("/api/stories/curate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceUrl: sourceUrl.trim() || undefined,
          makerName: makerName.trim() || undefined,
          productName: productName.trim() || undefined,
          mrr: mrrInput ? Number(mrrInput) : undefined,
          category,
          rawNotes,
          publish,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to generate case study.");
      } else {
        setDraft(data.draft as CuratedDraft);
        setProvider(data.provider || "deepseek");
        if (data.published && data.storyUrl) {
          setPublishedUrl(data.storyUrl);
        } else if (data.publishError) {
          setError(data.publishError);
        }
      }
    } catch {
      setError(isZh ? "网络异常，请重试。" : "Network error.");
    } finally {
      setLoading(false);
      setPublishing(false);
    }
  };

  return (
    <div className="mt-6 space-y-5">
      <div className="rounded-3xl border border-emerald-500/25 bg-[#0B0B0F] p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-base font-bold text-white">
              <BookOpen className="h-5 w-5 text-emerald-400" />
              <h2>
                {isZh
                  ? "AI 独立开发者故事 & 赚钱项目采集器"
                  : "AI Founder Story & Project Curator"}
              </h2>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              {isZh
                ? "贴入任意独立产品官网或采访素材，DeepSeek 30 秒提炼中英双语结构化项目拆解 + 3 平台引流短文（小红书/即刻/X），一键发布到全站故事与项目库。"
                : "Paste any product URL or interview notes — DeepSeek extracts a structured bilingual case study, project card, and 3 promo posts ready to publish to /stories."}
            </p>
          </div>
          {provider && (
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-emerald-300">
              {provider}
            </span>
          )}
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="url"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder={
              isZh ? "产品官网 / 采访链接（选填）" : "Product or interview URL (optional)"
            }
            className="h-10 rounded-xl border border-white/10 bg-black/50 px-3 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500/50 focus:outline-none lg:col-span-2"
          />
          <input
            type="text"
            value={makerName}
            onChange={(e) => setMakerName(e.target.value)}
            placeholder={isZh ? "创始人名字（如 Danny Postma）" : "Founder Name"}
            className="h-10 rounded-xl border border-white/10 bg-black/50 px-3 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500/50 focus:outline-none"
          />
          <input
            type="text"
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            placeholder={isZh ? "代表产品名（如 HeadshotPro）" : "Product Name"}
            className="h-10 rounded-xl border border-white/10 bg-black/50 px-3 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500/50 focus:outline-none"
          />
          <input
            type="number"
            min={0}
            value={mrrInput}
            onChange={(e) => setMrrInput(e.target.value)}
            placeholder="MRR ($/mo)"
            className="h-10 rounded-xl border border-white/10 bg-black/50 px-3 font-mono text-xs text-emerald-300 placeholder:text-zinc-600 focus:border-emerald-500/50 focus:outline-none"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as StoryCategory)}
            aria-label="Story category"
            className="h-10 rounded-xl border border-white/10 bg-black/50 px-3 text-xs text-zinc-100 focus:border-emerald-500/50 focus:outline-none"
          >
            <option value="solo_millionaire" className="bg-zinc-950">
              {isZh ? "单人年入百万美金" : "Solo $1M+ ARR"}
            </option>
            <option value="ai_pivot" className="bg-zinc-950">
              {isZh ? "AI 浪潮逆袭" : "AI Wave Breakout"}
            </option>
            <option value="ship_fast" className="bg-zinc-950">
              {isZh ? "快速试错 / 产品矩阵" : "Ship Fast & Portfolio"}
            </option>
            <option value="seo_growth" className="bg-zinc-950">
              {isZh ? "SEO 与自然流量" : "SEO & Organic Growth"}
            </option>
            <option value="micro_saas_exit" className="bg-zinc-950">
              {isZh ? "微型 SaaS 与出售" : "Micro-SaaS & Exits"}
            </option>
          </select>
        </div>

        <textarea
          rows={4}
          value={rawNotes}
          onChange={(e) => setRawNotes(e.target.value)}
          placeholder={
            isZh
              ? "粘贴这段项目的背景、X 推文、英文采访摘要或产品亮点（至少 10 个字）..."
              : "Paste raw notes, X thread, or interview excerpt (10+ chars)..."
          }
          className="mt-3 w-full rounded-2xl border border-white/10 bg-black/50 p-3.5 text-xs leading-relaxed text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500/50 focus:outline-none"
        />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] text-zinc-500">
            {userEmail
              ? isZh
                ? "已登录：支持一键直接发布到线上 /stories 与首页项目库"
                : "Signed in: 1-click publish directly to live /stories & homepage"
              : isZh
                ? "未登录可先预览 AI 拆解；登录后即可一键发布入库"
                : "Preview AI teardown freely; sign in to publish live to Supabase"}
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => runCurate(false)}
              disabled={loading || publishing || rawNotes.trim().length < 10}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-bold text-zinc-200 hover:bg-white/10 disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
              )}
              <span>{isZh ? "AI 拆解预览" : "Preview AI Teardown"}</span>
            </button>

            <button
              type="button"
              onClick={() => runCurate(true)}
              disabled={
                loading ||
                publishing ||
                !userEmail ||
                rawNotes.trim().length < 10
              }
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-400 px-4 text-xs font-bold text-zinc-950 shadow-[0_0_20px_rgba(52,211,153,0.3)] hover:bg-emerald-300 disabled:opacity-50"
            >
              {publishing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span>{isZh ? "AI 拆解并直接上线" : "Generate & Publish Live"}</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
            {error}
          </div>
        )}

        {publishedUrl && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-xs font-semibold text-emerald-200">
            <span>
              {isZh
                ? "🎉 案例已写入 Supabase 并上线至全站故事库与首页项目库！"
                : "🎉 Story published live to Supabase & /stories!"}
            </span>
            <Link
              href={publishedUrl}
              className="inline-flex items-center gap-1 font-mono text-emerald-300 underline"
            >
              <span>{publishedUrl}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </div>

      {draft && (
        <div className="space-y-4 rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-mono text-[11px] font-bold text-emerald-400">
                {draft.makerName} · {formatMrr(draft.totalMrr)}/mo · /stories/
                {draft.slug}
              </div>
              <h3 className="mt-1 text-lg font-bold text-white">
                {isZh ? draft.headlineZh : draft.headlineEn}
              </h3>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-zinc-300">
            {isZh ? draft.summaryZh : draft.summaryEn}
          </p>

          <div className="rounded-2xl border border-white/10 bg-black/40 p-4">
            <div className="font-mono text-[10px] font-bold uppercase text-emerald-400">
              {isZh ? "第一笔收入是怎么赚到的" : "HOW THEY MADE THEIR FIRST DOLLAR"}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
              {isZh ? draft.howFirstDollarZh : draft.howFirstDollarEn}
            </p>
          </div>

          {/* 3 Ready-to-Post Traffic Promo Captions */}
          <div className="grid gap-3 md:grid-cols-3">
            {(
              [
                ["xhs", "小红书引流短文", draft.promoXhs],
                ["jike", "即刻独立开发圈", draft.promoJike],
                ["x", "X / Twitter (EN)", draft.promoX],
              ] as const
            ).map(([k, label, text]) => (
              <div
                key={k}
                className="rounded-2xl border border-white/10 bg-black/40 p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-bold text-emerald-300">
                    {label}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(text);
                      setCopiedKey(k);
                      setTimeout(() => setCopiedKey(null), 1500);
                    }}
                    aria-label={`Copy ${label}`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
                  >
                    {copiedKey === k ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-[11px] leading-relaxed text-zinc-300">
                  {text}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
