"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Check,
  Copy,
  Crown,
  Download,
  GitCommitHorizontal,
  Loader2,
  Lock,
  Send,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type { MakerProfile } from "@/types/profile";
import { cn, formatMrr } from "@/lib/utils";

interface SavedDigest {
  id: string;
  week_label: string;
  commits_count: number;
  active_repos: string[];
  mrr_current: number;
  mrr_delta: number;
  verified_source: string;
  milestones_hit: string[];
  post_x: string;
  post_v2ex: string;
  post_jike: string;
  created_at: string;
}

export function WeeklyDigestStudio({
  profile,
  isZh,
  userEmail,
  onUpdateProfile,
}: {
  profile: MakerProfile;
  isZh: boolean;
  userEmail: string | null;
  onUpdateProfile: (patch: Partial<MakerProfile>) => void;
}) {
  const [prevMrr, setPrevMrr] = useState<string>(
    String(Math.max(0, profile.totalMrr - 150))
  );
  const [highlight, setHighlight] = useState("");
  const [publishPublic, setPublishPublic] = useState(true);
  const [streakWeeks, setStreakWeeks] = useState<number>(0);
  const [ratio, setRatio] = useState<"16:9" | "3:4">("16:9");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [requiresPro, setRequiresPro] = useState(false);
  const [provider, setProvider] = useState<string | null>(null);
  const isPro = profile.plan === "pro" || profile.plan === "lifetime";
  const [telegramSent, setTelegramSent] = useState(false);
  const [commitTitles, setCommitTitles] = useState<string[]>([]);
  const [currentDigest, setCurrentDigest] = useState<SavedDigest | null>(null);
  const [posters, setPosters] = useState<{
    landscape: string;
    portrait: string;
  } | null>(null);
  const [history, setHistory] = useState<SavedDigest[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!userEmail) return;
    fetch("/api/digest/weekly")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.digests)) {
          setHistory(data.digests as SavedDigest[]);
        }
      })
      .catch(() => {});
  }, [userEmail]);

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);
    setRequiresPro(false);
    setTelegramSent(false);
    try {
      const res = await fetch("/api/digest/weekly", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: profile.username || "maker",
          name: profile.name || "Maker",
          githubHandle: profile.githubHandle || undefined,
          mrrCurrent: Number(profile.totalMrr) || 0,
          mrrPrevious:
            prevMrr.trim() !== "" ? Number(prevMrr) || 0 : undefined,
          verifiedSource: profile.revenueSource,
          shippedHighlight: highlight.trim() || undefined,
          publishPublic,
          telegramChatId: isPro
            ? profile.telegramChatId?.trim() || undefined
            : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 402 || data.requiresPro) {
          setRequiresPro(true);
        }
        setError(data.error || "Failed to generate weekly digest.");
      } else {
        const d: SavedDigest = {
          id: data.id,
          ...data.digest,
        };
        setCurrentDigest(d);
        setPosters(data.posters);
        setProvider(data.provider || null);
        setTelegramSent(Boolean(data.telegramSent));
        if (typeof data.streakWeeks === "number") {
          setStreakWeeks(data.streakWeeks);
        }
        setCommitTitles(Array.isArray(data.commitTitles) ? data.commitTitles : []);
        setHistory((prev) => [d, ...prev.filter((x) => x.id !== d.id)].slice(0, 12));
      }
    } catch {
      setError(
        isZh ? "网络异常，生成战报失败。" : "Network error generating digest."
      );
    } finally {
      setGenerating(false);
    }
  };

  const defaultPosterParams = new URLSearchParams({
    name: profile.name || "Maker",
    username: profile.username || "maker",
    week: currentDigest?.week_label || "2026-W50",
    mrr: String(profile.totalMrr || 0),
    delta: String(
      currentDigest?.mrr_delta ??
        Math.max(0, profile.totalMrr - (Number(prevMrr) || 0))
    ),
    commits: String(currentDigest?.commits_count ?? 14),
    repos: (currentDigest?.active_repos ?? profile.products.map((p) => p.name))
      .slice(0, 3)
      .join(","),
    verified: String(profile.revenueSource !== "public_reported"),
    highlight:
      highlight.trim() ||
      currentDigest?.milestones_hit?.[0] ||
      "Shipping every week in public",
  });

  const activePosterUrl =
    ratio === "16:9"
      ? posters?.landscape ||
        `/api/og/digest?ratio=16:9&${defaultPosterParams.toString()}`
      : posters?.portrait ||
        `/api/og/digest?ratio=3:4&${defaultPosterParams.toString()}`;

  const copyPost = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  return (
    <div className="mt-6 space-y-6">
      {/* Top Control Card */}
      <div className="rounded-3xl border border-emerald-500/25 bg-[#0B0B0F] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-sm font-bold text-white">
              <Calendar className="h-5 w-5 text-emerald-400" />
              <h2>
                {isZh
                  ? "Build-in-Public「周五自动战报机」"
                  : "Build-in-Public Friday Auto-Digest Machine"}
              </h2>
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                16:9 + 3:4
              </span>
              {!isPro && userEmail && (
                <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                  {isZh
                    ? `免费版试用 ${Math.min(history.length, 1)}/1`
                    : `Free Trial ${Math.min(history.length, 1)}/1`}
                </span>
              )}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
              {isZh
                ? "自动抓取你过去 7 天的 GitHub 真实提交与发版记录 + MRR 变动，10 秒交付「高清脱敏战报图（横版 X + 竖版即刻/小红书）」与 X / V2EX / 即刻三套即用文案。"
                : "Auto-pulls your last 7 days of real GitHub commits + MRR delta to ship redacted 16:9 & 3:4 report posters + native X, V2EX, and Jike posts in 10 seconds."}
            </p>
          </div>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={generating}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-400 px-5 text-xs font-bold text-zinc-950 shadow-[0_0_24px_rgba(52,211,153,0.3)] transition-colors hover:bg-emerald-300 disabled:opacity-50"
          >
            {generating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            <span>
              {generating
                ? isZh
                  ? "正在拉取 GitHub & 生成战报..."
                  : "Fetching GitHub & Generating..."
                : isZh
                  ? "一键生成本周战报包"
                  : "Generate Friday Report Pack"}
            </span>
          </button>
        </div>

        {/* Inputs */}
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-[11px] font-semibold text-zinc-400">
              {isZh ? "上周 MRR（用于算本周净增）" : "Last Week MRR ($)"}
            </label>
            <input
              type="number"
              min={0}
              value={prevMrr}
              onChange={(e) => setPrevMrr(e.target.value)}
              className="mt-1 h-9 w-full rounded-xl border border-white/10 bg-black/50 px-3 font-mono text-xs text-emerald-300 focus:border-emerald-500/50 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-zinc-400">
              {isZh
                ? "本周最大亮点（可选，自动融入战报图与三平台文案）"
                : "Weekly Highlight (optional — woven into poster & posts)"}
            </label>
            <input
              type="text"
              value={highlight}
              onChange={(e) => setHighlight(e.target.value)}
              placeholder={
                isZh
                  ? "例如：上线了 V2 支付闭环，迎来第 3 位年付 Pro 用户！"
                  : "e.g., Shipped v2 checkout flow & landed 3 annual Pro users!"
              }
              className="mt-1 h-9 w-full rounded-xl border border-white/10 bg-black/50 px-3 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500/50 focus:outline-none"
            />
          </div>
        </div>

        {/* Public Friday Ship Feed & Streak Toggle */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.05] px-4 py-2.5">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-200">
            <input
              type="checkbox"
              checked={publishPublic}
              onChange={(e) => setPublishPublic(e.target.checked)}
              className="h-4 w-4 accent-emerald-400"
            />
            <span>
              {isZh
                ? "公开到首页「周五交作业广场」& 累计连更 🔥 Streak 勋章"
                : "Publish to public Friday Ship Feed & earn 🔥 Streak badge"}
            </span>
          </label>
          {streakWeeks > 0 && (
            <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-amber-300">
              🔥 {streakWeeks}w Streak
            </span>
          )}
        </div>

        {/* Friday Auto Cron + Telegram Settings (Pro Gated) */}
        <div
          className={cn(
            "mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-black/40 px-4 py-3",
            !isPro && "opacity-75"
          )}
        >
          <label
            className={cn(
              "inline-flex items-center gap-2.5 text-xs text-zinc-200",
              isPro ? "cursor-pointer" : "cursor-not-allowed"
            )}
          >
            <input
              type="checkbox"
              disabled={!isPro}
              checked={isPro && Boolean(profile.weeklyDigestEnabled)}
              onChange={(e) =>
                onUpdateProfile({ weeklyDigestEnabled: e.target.checked })
              }
              className="h-4 w-4 accent-emerald-400 disabled:cursor-not-allowed"
            />
            <span>
              {isZh
                ? "开启每周五 16:00 自动汇总战报（记得点右上角保存生效）"
                : "Auto-generate every Friday at 16:00 UTC+8 (Save profile to enable)"}
            </span>
            {!isPro && (
              <span className="inline-flex items-center gap-1 rounded bg-amber-400/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                <Lock className="h-2.5 w-2.5" />
                PRO
              </span>
            )}
          </label>

          <div className="flex items-center gap-2">
            {isPro ? (
              <>
                <Send className="h-3.5 w-3.5 text-cyan-400" />
                <input
                  type="text"
                  value={profile.telegramChatId || ""}
                  onChange={(e) =>
                    onUpdateProfile({ telegramChatId: e.target.value })
                  }
                  placeholder={
                    isZh
                      ? "Telegram Chat ID（可选直推）"
                      : "Telegram Chat ID (optional)"
                  }
                  className="h-8 w-52 rounded-lg border border-white/10 bg-black/60 px-2.5 font-mono text-[11px] text-zinc-200 placeholder:text-zinc-600 focus:border-cyan-400/50 focus:outline-none"
                />
              </>
            ) : (
              <Link
                href="/pricing"
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-amber-400 px-3 font-mono text-[11px] font-bold text-zinc-950 hover:bg-amber-300"
              >
                <Crown className="h-3 w-3" />
                <span>{isZh ? "升级 Pro 开启自动推送" : "Upgrade for Auto-Push"}</span>
              </Link>
            )}
          </div>
        </div>

        {requiresPro && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
            <div className="flex items-center gap-2">
              <Crown className="h-4 w-4 shrink-0 text-amber-400" />
              <span>
                {isZh
                  ? "本周免费基础战报（1 次/周）已生成。升级 Pro 解锁 AI 深度复盘文案、去水印海报、无限重生成与 Telegram 自动直推。"
                  : "You've used your free weekly basic digest (1/week). Upgrade to Pro for AI deep copy, watermark-free posters, unlimited runs & Telegram auto-push."}
              </span>
            </div>
            <Link
              href="/pricing"
              className="inline-flex h-8 shrink-0 items-center rounded-lg bg-amber-400 px-3 font-mono text-[11px] font-bold text-zinc-950 hover:bg-amber-300"
            >
              {isZh ? "升级 Pro · $5/月或$29/年 →" : "Upgrade Pro · $5/mo →"}
            </Link>
          </div>
        )}

        {error && !requiresPro && (
          <div className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
            {error}
          </div>
        )}

        {/* Detected Milestones + Real GitHub Commits Summary */}
        {currentDigest && (
          <div className="mt-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.05] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1 font-mono font-bold text-emerald-300">
                  <GitCommitHorizontal className="h-3.5 w-3.5" />
                  {currentDigest.commits_count} commits (7d)
                </span>
                <span className="inline-flex items-center gap-1 font-mono font-bold text-cyan-300">
                  <TrendingUp className="h-3.5 w-3.5" />
                  {formatMrr(currentDigest.mrr_current)}/mo
                  {currentDigest.mrr_delta > 0
                    ? ` (+${formatMrr(currentDigest.mrr_delta)})`
                    : ""}
                </span>
                {provider && (
                  <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                    AI: {provider}
                  </span>
                )}
                {telegramSent && (
                  <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                    Telegram ✓
                  </span>
                )}
              </div>
              <span className="font-mono text-[11px] text-zinc-400">
                {currentDigest.week_label}
              </span>
            </div>

            {currentDigest.milestones_hit.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {currentDigest.milestones_hit.map((m) => (
                  <span
                    key={m}
                    className="rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-amber-300"
                  >
                    🏆 {m}
                  </span>
                ))}
              </div>
            )}

            {commitTitles.length > 0 && (
              <div className="mt-2.5 space-y-1 border-t border-white/[0.08] pt-2.5 font-mono text-[11px] text-zinc-400">
                {commitTitles.slice(0, 4).map((t, idx) => (
                  <div key={idx} className="truncate">
                    • {t}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Dual-Ratio Poster Preview + Download */}
      <div className="rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-white">
              {isZh ? "高清脱敏战报海报" : "Redacted Report Poster"}
            </h3>
            <div className="inline-flex rounded-xl border border-white/10 bg-black/50 p-0.5 font-mono text-[11px]">
              <button
                type="button"
                onClick={() => setRatio("16:9")}
                className={cn(
                  "rounded-lg px-2.5 py-1 transition-colors",
                  ratio === "16:9"
                    ? "bg-emerald-400 font-bold text-zinc-950"
                    : "text-zinc-400 hover:text-white"
                )}
              >
                16:9 X / V2EX
              </button>
              <button
                type="button"
                onClick={() => setRatio("3:4")}
                className={cn(
                  "rounded-lg px-2.5 py-1 transition-colors",
                  ratio === "3:4"
                    ? "bg-emerald-400 font-bold text-zinc-950"
                    : "text-zinc-400 hover:text-white"
                )}
              >
                3:4 即刻 / 小红书
              </button>
            </div>
          </div>

          <a
            href={activePosterUrl}
            download={`${profile.username || "maker"}-friday-${ratio.replace(":", "x")}.png`}
            className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
          >
            <Download className="h-3.5 w-3.5" />
            <span>
              {isZh ? `下载 ${ratio} PNG` : `Download ${ratio} PNG`}
            </span>
          </a>
        </div>

        <div
          className={cn(
            "mx-auto mt-4 overflow-hidden rounded-2xl border border-white/10 bg-black",
            ratio === "3:4" ? "max-w-sm" : "w-full"
          )}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={activePosterUrl}
            alt="Weekly Build in Public report poster"
            className={cn(
              "w-full object-cover",
              ratio === "3:4" ? "aspect-[3/4]" : "aspect-[16/9]"
            )}
          />
        </div>
      </div>

      {/* 3 Platform Native Posts */}
      {currentDigest && (
        <div className="grid gap-4 md:grid-cols-3">
          {(
            [
              ["x", "X / Twitter (EN Thread)", currentDigest.post_x],
              ["v2ex", "V2EX（干货复盘风）", currentDigest.post_v2ex],
              ["jike", "即刻 / 小红书（接地气）", currentDigest.post_jike],
            ] as const
          ).map(([key, title, body]) => (
            <div
              key={key}
              className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0B0B0F] p-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-emerald-300">
                    {title}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {key === "x" && (
                      <button
                        type="button"
                        onClick={() =>
                          window.open(
                            `https://twitter.com/intent/tweet?text=${encodeURIComponent(body)}`,
                            "_blank",
                            "noopener,noreferrer"
                          )
                        }
                        aria-label="Post to X"
                        className="rounded-md border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[10px] font-bold text-white hover:bg-white/15"
                      >
                        𝕏 Post
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => copyPost(key, body)}
                      aria-label={`Copy ${title}`}
                      className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-zinc-200 hover:bg-white/10"
                    >
                      {copiedKey === key ? (
                        <Check className="h-3 w-3 text-emerald-400" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>{copiedKey === key ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-xs leading-relaxed text-zinc-300">
                  {body}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Past Weekly Digests Archive */}
      {history.length > 0 && (
        <div className="rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-5">
          <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-400">
            {isZh
              ? `历史战报档案 (${history.length})`
              : `Past Weekly Digests (${history.length})`}
          </h3>
          <div className="mt-3 space-y-2">
            {history.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setCurrentDigest(item)}
                className={cn(
                  "flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors",
                  currentDigest?.id === item.id
                    ? "border-emerald-500/40 bg-emerald-500/10 text-white"
                    : "border-white/[0.06] bg-black/30 text-zinc-300 hover:border-white/15"
                )}
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold text-emerald-400">
                    {item.week_label}
                  </span>
                  <span>
                    {formatMrr(item.mrr_current)}/mo · {item.commits_count}{" "}
                    commits
                  </span>
                </div>
                <span className="font-mono text-[10px] text-zinc-500">
                  {new Date(item.created_at).toLocaleDateString()}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
