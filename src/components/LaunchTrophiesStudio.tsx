"use client";

import { useEffect, useState } from "react";
import {
  Award,
  CheckCircle2,
  ExternalLink,
  Link2,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import type { LaunchTrophy, LaunchTrophyPlatform } from "@/types/profile";

interface LaunchTrophiesStudioProps {
  isZh: boolean;
}

const PLATFORM_META: Record<
  LaunchTrophyPlatform,
  { label: string; accent: string; badgeBg: string }
> = {
  appstore: {
    label: "App Store",
    accent: "text-sky-400",
    badgeBg: "border-sky-500/30 bg-sky-500/10 text-sky-300",
  },
  producthunt: {
    label: "Product Hunt",
    accent: "text-orange-400",
    badgeBg: "border-orange-500/30 bg-orange-500/10 text-orange-300",
  },
  hackernews: {
    label: "Hacker News",
    accent: "text-amber-400",
    badgeBg: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  },
  reddit: {
    label: "Reddit",
    accent: "text-rose-400",
    badgeBg: "border-rose-500/30 bg-rose-500/10 text-rose-300",
  },
  v2ex: {
    label: "V2EX",
    accent: "text-zinc-300",
    badgeBg: "border-zinc-500/30 bg-zinc-500/10 text-zinc-300",
  },
  x: {
    label: "X",
    accent: "text-zinc-200",
    badgeBg: "border-white/15 bg-white/[0.06] text-zinc-200",
  },
};

function detectPlatformHint(raw: string): "api" | "link" | null {
  const lower = raw.toLowerCase();
  if (
    lower.includes("apps.apple.com") ||
    lower.includes("itunes.apple.com") ||
    lower.includes("news.ycombinator.com") ||
    lower.includes("reddit.com") ||
    lower.includes("v2ex.com")
  ) {
    return "api";
  }
  if (
    lower.includes("producthunt.com") ||
    lower.includes("x.com") ||
    lower.includes("twitter.com")
  ) {
    return "link";
  }
  return null;
}

export function LaunchTrophiesStudio({ isZh }: LaunchTrophiesStudioProps) {
  const [trophies, setTrophies] = useState<LaunchTrophy[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [refreshingId, setRefreshingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [urlInput, setUrlInput] = useState("");
  const [customTitle, setCustomTitle] = useState("");
  const [customMetric, setCustomMetric] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const hint = detectPlatformHint(urlInput);

  useEffect(() => {
    let active = true;
    fetch("/api/verify/launch-trophy")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.launchTrophies)) {
          setTrophies(data.launchTrophies);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!urlInput.trim() || submitting) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/verify/launch-trophy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: urlInput.trim(),
          customTitle: customTitle.trim() || undefined,
          customMetric: customMetric.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: data.error || (isZh ? "验真失败，请检查链接格式" : "Verification failed"),
        });
        return;
      }
      if (Array.isArray(data.launchTrophies)) {
        setTrophies(data.launchTrophies);
      }
      setUrlInput("");
      setCustomTitle("");
      setCustomMetric("");
      const isApi = data.trophy?.verificationLevel === "api_verified";
      setFeedback({
        type: "ok",
        text: isZh
          ? isApi
            ? `已通过官方 API 实时验真并上墙：${data.trophy.title}（${data.trophy.metricPrimary}）`
            : `已添加原帖直达战绩（Link 模式）：${data.trophy.title}`
          : isApi
            ? `API Verified & added: ${data.trophy.title} (${data.trophy.metricPrimary})`
            : `Added link-backed launch trophy: ${data.trophy.title}`,
      });
    } catch {
      setFeedback({
        type: "err",
        text: isZh ? "网络异常，请稍后重试" : "Network error, please retry",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRefresh(trophy: LaunchTrophy) {
    setRefreshingId(trophy.id);
    setFeedback(null);
    try {
      const res = await fetch("/api/verify/launch-trophy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: trophy.url,
          customTitle: trophy.verificationLevel === "link_only" ? trophy.title : undefined,
          customMetric:
            trophy.verificationLevel === "link_only" ? trophy.metricPrimary : undefined,
        }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.launchTrophies)) {
        setTrophies(data.launchTrophies);
      } else if (!res.ok) {
        setFeedback({
          type: "err",
          text: data.error || (isZh ? "刷新失败，请稍后重试" : "Refresh failed"),
        });
      }
    } catch {
      setFeedback({
        type: "err",
        text: isZh ? "网络异常，刷新失败" : "Network error while refreshing",
      });
    } finally {
      setRefreshingId(null);
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/verify/launch-trophy?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (res.ok && Array.isArray(data.launchTrophies)) {
        setTrophies(data.launchTrophies);
      } else if (!res.ok) {
        setFeedback({
          type: "err",
          text: data.error || (isZh ? "移除失败，请稍后重试" : "Remove failed"),
        });
      }
    } catch {
      setFeedback({
        type: "err",
        text: isZh ? "网络异常，移除失败" : "Network error while removing",
      });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Award className="h-5 w-5 text-amber-400" />
            <h3>
              {isZh
                ? "多平台发布与推广战绩墙（Launch Trophies）"
                : "Multi-Platform Launch Trophies"}
            </h3>
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-400">
              {trophies.length}/6
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
            {isZh
              ? "App Store / Show HN / Reddit / V2EX 由服务端直连官方公开 API 实时真验（亮绿标）；Product Hunt / X 严格校验原帖链接并展示直达核验卡片（不混发绿标）。"
              : "App Store, Show HN, Reddit & V2EX are verified live via official public JSON APIs (green badge). Product Hunt & X are validated link-only trophies with 1-click source proof."}
          </p>
        </div>
      </div>

      <form onSubmit={handleAdd} className="mt-4 space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="url"
            required
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder={
              isZh
                ? "粘贴 App Store / Show HN / Product Hunt / Reddit / V2EX / X 帖子链接..."
                : "Paste App Store / Show HN / Product Hunt / Reddit / V2EX / X URL..."
            }
            className="flex-1 rounded-xl border border-white/[0.1] bg-white/[0.03] px-3.5 py-2.5 text-base text-white placeholder:text-xs placeholder:text-zinc-500 focus:border-emerald-500/50 focus:outline-none sm:text-xs"
          />
          <button
            type="submit"
            disabled={submitting || !urlInput.trim() || trophies.length >= 6}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
            <span>{isZh ? "验真并上墙" : "Verify & Add"}</span>
          </button>
        </div>

        {hint === "api" && (
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>
              {isZh
                ? "已识别官方公开 API 平台：将自动拉取真实评分/赞数并打 LIVE VERIFIED 绿标"
                : "Official public API detected: metrics will be fetched live with API VERIFIED badge"}
            </span>
          </div>
        )}

        {hint === "link" && (
          <div className="grid gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-3 sm:grid-cols-2">
            <input
              type="text"
              maxLength={72}
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder={
                isZh
                  ? "标题（可选，如 Daytrace v2.0 Launch）"
                  : "Title (optional, e.g. Daytrace v2.0)"
              }
              className="rounded-lg border border-white/[0.08] bg-black/30 px-3 py-2 text-base text-white placeholder:text-xs placeholder:text-zinc-500 focus:border-amber-500/50 focus:outline-none sm:text-xs"
            />
            <input
              type="text"
              maxLength={42}
              value={customMetric}
              onChange={(e) => setCustomMetric(e.target.value)}
              placeholder={
                isZh
                  ? "战绩标签（如 #2 Product of the Day / 120k 曝光）"
                  : "Highlight (e.g. #2 Product of the Day)"
              }
              className="rounded-lg border border-white/[0.08] bg-black/30 px-3 py-2 text-base text-white placeholder:text-xs placeholder:text-zinc-500 focus:border-amber-500/50 focus:outline-none sm:text-xs"
            />
          </div>
        )}

        {feedback && (
          <div
            className={`rounded-xl px-3.5 py-2.5 text-xs ${
              feedback.type === "ok"
                ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                : "border border-red-500/30 bg-red-500/10 text-red-300"
            }`}
          >
            {feedback.text}
          </div>
        )}
      </form>

      <div className="mt-4">
        {loading ? (
          <div className="flex items-center gap-2 py-4 text-xs text-zinc-500">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>{isZh ? "加载已验真战绩..." : "Loading trophies..."}</span>
          </div>
        ) : trophies.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/[0.08] bg-white/[0.015] px-4 py-4 text-xs text-zinc-500">
            {isZh
              ? "还没有添加发布战绩。粘贴你的 App Store 链接、Show HN / Reddit / V2EX 爆帖或 Product Hunt 发布页，即可在主页生成高信任战绩奖杯墙。"
              : "No launch trophies yet. Paste your App Store app, Show HN, Reddit, V2EX, or Product Hunt link to showcase your proof of distribution."}
          </div>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {trophies.map((trophy) => {
              const pm = PLATFORM_META[trophy.platform] ?? PLATFORM_META.x;
              const isApi = trophy.verificationLevel === "api_verified";
              return (
                <div
                  key={trophy.id}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${pm.badgeBg}`}
                      >
                        {pm.label}
                      </span>
                      {isApi ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-emerald-400">
                          <CheckCircle2 className="h-2.5 w-2.5" />
                          API VERIFIED
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-zinc-400">
                          <Link2 className="h-2.5 w-2.5" />
                          LINK
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 truncate text-xs font-semibold text-white">
                      {trophy.title}
                    </p>
                    <p className={`mt-0.5 font-mono text-xs font-bold ${pm.accent}`}>
                      {trophy.metricPrimary}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {isApi && (
                      <button
                        type="button"
                        onClick={() => handleRefresh(trophy)}
                        disabled={refreshingId === trophy.id}
                        aria-label={isZh ? "重新拉取最新数据" : "Refresh live metrics"}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-zinc-400 transition hover:text-emerald-400 disabled:opacity-50"
                      >
                        <RefreshCw
                          className={`h-3.5 w-3.5 ${
                            refreshingId === trophy.id ? "animate-spin" : ""
                          }`}
                        />
                      </button>
                    )}
                    <a
                      href={trophy.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={isZh ? "查看原帖" : "Open source link"}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-zinc-400 transition hover:text-white"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDelete(trophy.id)}
                      disabled={deletingId === trophy.id}
                      aria-label={isZh ? "移除战绩" : "Remove trophy"}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-zinc-400 transition hover:text-red-400 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
