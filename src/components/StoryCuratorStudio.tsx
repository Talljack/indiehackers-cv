"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Inbox,
  Loader2,
  Mail,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  Wand2,
  XCircle,
} from "lucide-react";
import type { StoryCategory } from "@/types/profile";
import { cn, formatMrr } from "@/lib/utils";

interface DbStoryItem {
  id: string;
  slug: string;
  maker_name: string;
  headline_zh: string;
  headline_en: string;
  website?: string | null;
  total_mrr: number;
  category: string;
  published: boolean;
  promo_xhs?: string | null;
  created_at: string;
}

interface SubmissionItem {
  id: string;
  maker_name: string;
  username: string;
  x_handle?: string | null;
  github_handle?: string | null;
  website?: string | null;
  mrr_estimate?: string | null;
  story_pitch?: string | null;
  submitted_by?: string | null;
  status: "pending" | "approved" | "rejected";
  created_at: string;
}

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

  // Admin Community Submissions Review Queue
  const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);
  const [subsLoading, setSubsLoading] = useState(false);
  const [subsFilter, setSubsFilter] = useState<"pending" | "all">("pending");
  const [updatingSubId, setUpdatingSubId] = useState<string | null>(null);

  const loadSubmissions = useCallback(async () => {
    if (!userEmail) return;
    setSubsLoading(true);
    try {
      const res = await fetch("/api/admin/submissions");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.submissions)) {
          setSubmissions(data.submissions as SubmissionItem[]);
        }
      }
    } catch {
      // ignore
    } finally {
      setSubsLoading(false);
    }
  }, [userEmail]);

  // Admin Newsletter Subscribers & Broadcast Studio
  const [subscribers, setSubscribers] = useState<
    { id: string; email: string; source: string; locale: string; created_at: string }[]
  >([]);
  const [nlSubject, setNlSubject] = useState(
    isZh
      ? "本周精选 2 个高盈利独立项目拆解 · indiehackers.cv"
      : "2 Profitable Indie Project Teardowns This Week · indiehackers.cv"
  );
  const [nlHeadline, setNlHeadline] = useState(
    isZh
      ? "本周独立开发赚钱项目与冷启动复盘"
      : "Weekly Profitable Indie Projects & Cold-Start Playbooks"
  );
  const [nlBody, setNlBody] = useState("");
  const [nlCtaUrl, setNlCtaUrl] = useState("https://indiehackers.cv/stories");
  const [nlSending, setNlSending] = useState(false);
  const [nlNotice, setNlNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const loadSubscribers = useCallback(async () => {
    if (!userEmail) return;
    try {
      const res = await fetch("/api/admin/newsletter");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.subscribers)) {
          setSubscribers(data.subscribers);
        }
      }
    } catch {
      // ignore
    }
  }, [userEmail]);

  // Auto-Curated & DB Stories Management
  const [dbStories, setDbStories] = useState<DbStoryItem[]>([]);
  const [runningDaily, setRunningDaily] = useState(false);
  const [dailyResult, setDailyResult] = useState<{
    ok: boolean;
    text: string;
    storyUrl?: string;
  } | null>(null);

  const loadDbStories = useCallback(async () => {
    if (!userEmail) return;
    try {
      const res = await fetch("/api/admin/stories");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.stories)) {
          setDbStories(data.stories as DbStoryItem[]);
        }
      }
    } catch {
      // ignore
    }
  }, [userEmail]);

  const handleRunDailyCurateNow = async () => {
    setRunningDaily(true);
    setDailyResult(null);
    try {
      const res = await fetch("/api/cron/daily-curate", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setDailyResult({
          ok: false,
          text: data.error || "Failed to run daily auto-curator.",
        });
      } else if (data.skipped) {
        setDailyResult({
          ok: true,
          text: data.reason || (isZh ? "暂无新的未收录案例。" : "No new candidates."),
        });
      } else {
        setDailyResult({
          ok: true,
          text: isZh
            ? `🎉 已自动采集并上线：${data.headlineZh}（来源：${data.source}，邮件提醒已发送）`
            : `🎉 Published: ${data.headlineEn} (from ${data.source})`,
          storyUrl: data.storyUrl,
        });
        loadDbStories();
      }
    } catch {
      setDailyResult({
        ok: false,
        text: isZh ? "网络异常，采集失败。" : "Network error running daily curator.",
      });
    } finally {
      setRunningDaily(false);
    }
  };

  const handleToggleStoryPublished = async (id: string, nextPublished: boolean) => {
    try {
      const res = await fetch("/api/admin/stories", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, published: nextPublished }),
      });
      if (res.ok) {
        setDbStories((prev) =>
          prev.map((s) => (s.id === id ? { ...s, published: nextPublished } : s))
        );
      }
    } catch {
      // non-blocking
    }
  };

  const handleDeleteStory = async (id: string) => {
    if (!window.confirm(isZh ? "确定删除这篇自动采集案例？" : "Delete this story?")) {
      return;
    }
    try {
      const res = await fetch("/api/admin/stories", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (res.ok) {
        setDbStories((prev) => prev.filter((s) => s.id !== id));
      }
    } catch {
      // non-blocking
    }
  };

  useEffect(() => {
    loadSubmissions();
    loadSubscribers();
    loadDbStories();
  }, [loadSubmissions, loadSubscribers, loadDbStories]);

  const handleSendNewsletter = async (mode: "test" | "broadcast") => {
    if (
      mode === "broadcast" &&
      !window.confirm(
        isZh
          ? `确认通过 hello@indiehackers.cv 向 ${subscribers.length} 位订阅者群发这期周刊？`
          : `Send this newsletter issue to ${subscribers.length} subscribers from hello@indiehackers.cv?`
      )
    ) {
      return;
    }
    setNlSending(true);
    setNlNotice(null);
    try {
      const res = await fetch("/api/admin/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          subject: nlSubject,
          headline: nlHeadline,
          bodyMarkdown: nlBody,
          ctaLabel: isZh ? "阅读完整项目拆解 →" : "Read Full Teardowns →",
          ctaUrl: nlCtaUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNlNotice({ type: "err", text: data.error || "Send failed." });
      } else if (mode === "test") {
        setNlNotice({
          type: "ok",
          text: isZh
            ? `✅ 测试邮件已发送至 ${data.recipient}（发件人：hello@indiehackers.cv）`
            : `✅ Test email sent to ${data.recipient} from hello@indiehackers.cv`,
        });
      } else {
        setNlNotice({
          type: "ok",
          text: isZh
            ? `🚀 群发完成：成功投递 ${data.sentCount}/${data.totalRecipients} 位订阅者！`
            : `🚀 Broadcast complete: ${data.sentCount}/${data.totalRecipients} delivered!`,
        });
      }
    } catch {
      setNlNotice({
        type: "err",
        text: isZh ? "网络异常，发送失败。" : "Network error sending email.",
      });
    } finally {
      setNlSending(false);
    }
  };

  const handleUpdateSubmission = async (
    id: string,
    status: "pending" | "approved" | "rejected"
  ) => {
    setUpdatingSubId(id);
    try {
      const res = await fetch("/api/admin/submissions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (res.ok) {
        setSubmissions((prev) =>
          prev.map((s) => (s.id === id ? { ...s, status } : s))
        );
      }
    } finally {
      setUpdatingSubId(null);
    }
  };

  const handleImportSubmission = (sub: SubmissionItem) => {
    setMakerName(sub.maker_name || "");
    setSourceUrl(sub.website || "");
    const numericMrr = sub.mrr_estimate
      ? Number(sub.mrr_estimate.replace(/[^0-9.]/g, ""))
      : NaN;
    if (!Number.isNaN(numericMrr) && numericMrr > 0) {
      const isK = /k/i.test(sub.mrr_estimate || "");
      setMrrInput(String(isK && numericMrr < 1000 ? numericMrr * 1000 : numericMrr));
    }
    const notesParts = [
      `Founder: ${sub.maker_name} (@${sub.username})`,
      sub.x_handle ? `X: @${sub.x_handle}` : "",
      sub.github_handle ? `GitHub: ${sub.github_handle}` : "",
      sub.website ? `Website: ${sub.website}` : "",
      sub.mrr_estimate ? `Reported MRR: ${sub.mrr_estimate}` : "",
      sub.story_pitch ? `\nSubmission Pitch:\n${sub.story_pitch}` : "",
    ]
      .filter(Boolean)
      .join("\n");
    setRawNotes(notesParts);
    document
      .getElementById("ai-curator-card")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const visibleSubmissions =
    subsFilter === "pending"
      ? submissions.filter((s) => s.status === "pending")
      : submissions;
  const pendingCount = submissions.filter((s) => s.status === "pending").length;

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
      {/* Daily Auto-Curator Engine Control & Published Stories Manager */}
      <div className="rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/[0.08] via-[#0B0B0F] to-[#0B0B0F] p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-base font-bold text-white">
              <CalendarClock className="h-5 w-5 text-emerald-400" />
              <h2>
                {isZh
                  ? "全自动日更引擎（每日 09:00 自动上线）"
                  : "Daily Auto-Curator Engine (09:00 UTC+8)"}
              </h2>
              <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                AUTO LIVE · {dbStories.length}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              {isZh
                ? "每天自动从 Show HN & Reddit 高赞贴抓取 1 个未收录的真实独立产品，DeepSeek 生成中英双语拆解直接上线首页与 /stories，并将 3 平台引流文案发到你邮箱。"
                : "Runs daily at 09:00 UTC+8: discovers top Show HN & Reddit launches, generates a bilingual DeepSeek teardown, publishes live, and emails you promo copy."}
            </p>
          </div>

          <button
            type="button"
            disabled={runningDaily}
            onClick={handleRunDailyCurateNow}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-400 px-4 text-xs font-bold text-zinc-950 shadow-[0_0_20px_rgba(52,211,153,0.3)] hover:bg-emerald-300 disabled:opacity-50"
          >
            {runningDaily ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>
              {runningDaily
                ? isZh
                  ? "正在抓取并 AI 拆解..."
                  : "Discovering & Curating..."
                : isZh
                  ? "立即抓取 1 篇今日案例"
                  : "Run Daily Curate Now"}
            </span>
          </button>
        </div>

        {dailyResult && (
          <div
            className={cn(
              "mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs",
              dailyResult.ok
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
                : "border-red-500/40 bg-red-500/10 text-red-300"
            )}
          >
            <span>{dailyResult.text}</span>
            {dailyResult.storyUrl && (
              <Link
                href={dailyResult.storyUrl}
                className="inline-flex items-center gap-1 font-mono font-bold text-emerald-300 underline"
              >
                <span>{dailyResult.storyUrl}</span>
                <ExternalLink className="h-3 w-3" />
              </Link>
            )}
          </div>
        )}

        {dbStories.length > 0 && (
          <div className="mt-4 space-y-2">
            {dbStories.slice(0, 10).map((st) => (
              <div
                key={st.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-black/40 px-4 py-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase",
                        st.published
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-zinc-700/60 text-zinc-300"
                      )}
                    >
                      {st.published ? "LIVE" : "HIDDEN"}
                    </span>
                    <Link
                      href={`/stories/${st.slug}`}
                      className="truncate text-xs font-bold text-white hover:text-emerald-300"
                    >
                      {isZh ? st.headline_zh : st.headline_en}
                    </Link>
                  </div>
                  <div className="mt-1 font-mono text-[10px] text-zinc-500">
                    {st.maker_name}
                    {st.total_mrr > 0 ? ` · ${formatMrr(st.total_mrr)}/mo` : ""} ·{" "}
                    {new Date(st.created_at).toLocaleDateString()}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {st.promo_xhs && (
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(st.promo_xhs || "");
                        setCopiedKey(st.id);
                        setTimeout(() => setCopiedKey(null), 1500);
                      }}
                      aria-label={isZh ? "复制小红书文案" : "Copy promo copy"}
                      title={isZh ? "复制小红书文案" : "Copy promo copy"}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
                    >
                      {copiedKey === st.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleToggleStoryPublished(st.id, !st.published)}
                    aria-label={st.published ? "Unpublish story" : "Publish story"}
                    title={
                      st.published
                        ? isZh
                          ? "下架隐藏"
                          : "Unpublish"
                        : isZh
                          ? "重新上线"
                          : "Publish"
                    }
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
                  >
                    {st.published ? (
                      <EyeOff className="h-3.5 w-3.5 text-amber-300" />
                    ) : (
                      <Eye className="h-3.5 w-3.5 text-emerald-400" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteStory(st.id)}
                    aria-label="Delete story"
                    title={isZh ? "删除案例" : "Delete"}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-500/25 bg-red-500/10 text-red-300 hover:bg-red-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Admin Community Submissions Review Queue */}
      <div className="rounded-3xl border border-amber-500/25 bg-[#0B0B0F] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-base font-bold text-white">
              <Inbox className="h-5 w-5 text-amber-400" />
              <h2>
                {isZh
                  ? "社区投稿审核队列 (/submit)"
                  : "Community Submissions Review Queue"}
              </h2>
              <span className="rounded-full border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                {pendingCount} {isZh ? "待审" : "PENDING"}
              </span>
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              {isZh
                ? "审核外部开发者在 /submit 提交的产品与故事；支持一键导入下方 AI 拆解器直接生成双语案例并发布。"
                : "Review maker submissions from /submit — 1-click import into the AI Curator below or approve/reject."}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-xl border border-white/10 bg-black/50 p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setSubsFilter("pending")}
                className={cn(
                  "rounded-lg px-2.5 py-1 transition-colors",
                  subsFilter === "pending"
                    ? "bg-amber-400 text-zinc-950"
                    : "text-zinc-400 hover:text-white"
                )}
              >
                {isZh ? `待审核 (${pendingCount})` : `Pending (${pendingCount})`}
              </button>
              <button
                type="button"
                onClick={() => setSubsFilter("all")}
                className={cn(
                  "rounded-lg px-2.5 py-1 transition-colors",
                  subsFilter === "all"
                    ? "bg-amber-400 text-zinc-950"
                    : "text-zinc-400 hover:text-white"
                )}
              >
                {isZh ? `全部 (${submissions.length})` : `All (${submissions.length})`}
              </button>
            </div>
            <button
              type="button"
              onClick={loadSubmissions}
              disabled={subsLoading}
              aria-label={isZh ? "刷新投稿队列" : "Refresh submissions"}
              title={isZh ? "刷新投稿队列" : "Refresh submissions"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10 disabled:opacity-50"
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5", subsLoading && "animate-spin")}
              />
            </button>
          </div>
        </div>

        {subsLoading && submissions.length === 0 ? (
          <div className="mt-5 flex items-center justify-center gap-2 py-6 text-xs text-zinc-400">
            <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
            <span>{isZh ? "正在加载投稿..." : "Loading submissions..."}</span>
          </div>
        ) : visibleSubmissions.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-white/10 bg-black/30 px-4 py-6 text-center text-xs text-zinc-500">
            {subsFilter === "pending"
              ? isZh
                ? "当前没有待审核的社区投稿 🎉"
                : "All caught up — no pending submissions!"
              : isZh
                ? "暂无社区投稿记录。"
                : "No submissions yet."}
          </div>
        ) : (
          <div className="mt-4 space-y-2.5">
            {visibleSubmissions.map((sub) => (
              <div
                key={sub.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-white/[0.08] bg-black/40 p-4 sm:flex-row sm:items-start"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-white">
                      {sub.maker_name}
                    </span>
                    <span className="font-mono text-[11px] text-zinc-400">
                      @{sub.username}
                    </span>
                    {sub.mrr_estimate && (
                      <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                        {sub.mrr_estimate}
                      </span>
                    )}
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase",
                        sub.status === "approved"
                          ? "bg-emerald-500/15 text-emerald-300"
                          : sub.status === "rejected"
                            ? "bg-red-500/15 text-red-300"
                            : "bg-amber-500/15 text-amber-300"
                      )}
                    >
                      {sub.status}
                    </span>
                    {sub.website && (
                      <a
                        href={
                          sub.website.startsWith("http")
                            ? sub.website
                            : `https://${sub.website}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-[11px] text-cyan-400 hover:underline"
                      >
                        <span className="max-w-[180px] truncate">{sub.website}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    )}
                  </div>
                  {sub.story_pitch && (
                    <p className="line-clamp-3 text-xs leading-relaxed text-zinc-300">
                      {sub.story_pitch}
                    </p>
                  )}
                  <div className="font-mono text-[10px] text-zinc-500">
                    {sub.submitted_by ? `${sub.submitted_by} · ` : ""}
                    {new Date(sub.created_at).toLocaleString()}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleImportSubmission(sub)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/20"
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    <span>{isZh ? "导入 AI 拆解" : "Import to AI"}</span>
                  </button>
                  <button
                    type="button"
                    disabled={updatingSubId === sub.id}
                    onClick={() => handleUpdateSubmission(sub.id, "approved")}
                    aria-label={isZh ? "标记通过" : "Approve submission"}
                    title={isZh ? "标记通过" : "Approve submission"}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={updatingSubId === sub.id}
                    onClick={() => handleUpdateSubmission(sub.id, "rejected")}
                    aria-label={isZh ? "标记拒绝" : "Reject submission"}
                    title={isZh ? "标记拒绝" : "Reject submission"}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20 disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div
        id="ai-curator-card"
        className="rounded-3xl border border-emerald-500/25 bg-[#0B0B0F] p-6"
      >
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
            className="h-10 rounded-xl border border-white/10 bg-black/50 px-3 font-mono text-base text-zinc-100 placeholder:text-xs placeholder:text-zinc-600 focus:border-emerald-500/50 focus:outline-none sm:text-xs lg:col-span-2"
          />
          <input
            type="text"
            value={makerName}
            onChange={(e) => setMakerName(e.target.value)}
            placeholder={isZh ? "创始人名字（如 Danny Postma）" : "Founder Name"}
            className="h-10 rounded-xl border border-white/10 bg-black/50 px-3 text-base text-zinc-100 placeholder:text-xs placeholder:text-zinc-600 focus:border-emerald-500/50 focus:outline-none sm:text-xs"
          />
          <input
            type="text"
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            placeholder={isZh ? "代表产品名（如 HeadshotPro）" : "Product Name"}
            className="h-10 rounded-xl border border-white/10 bg-black/50 px-3 text-base text-zinc-100 placeholder:text-xs placeholder:text-zinc-600 focus:border-emerald-500/50 focus:outline-none sm:text-xs"
          />
          <input
            type="number"
            min={0}
            value={mrrInput}
            onChange={(e) => setMrrInput(e.target.value)}
            placeholder="MRR ($/mo)"
            className="h-10 rounded-xl border border-white/10 bg-black/50 px-3 font-mono text-base text-emerald-300 placeholder:text-xs placeholder:text-zinc-600 focus:border-emerald-500/50 focus:outline-none sm:text-xs"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as StoryCategory)}
            aria-label="Story category"
            className="h-10 rounded-xl border border-white/10 bg-black/50 px-3 text-base text-zinc-100 focus:border-emerald-500/50 focus:outline-none sm:text-xs"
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
          className="mt-3 w-full rounded-2xl border border-white/10 bg-black/50 p-3.5 text-base leading-relaxed text-zinc-100 placeholder:text-xs placeholder:text-zinc-600 focus:border-emerald-500/50 focus:outline-none sm:text-xs"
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
      {/* Admin Newsletter Subscribers & 1-Click Broadcast */}
      <div className="rounded-3xl border border-cyan-500/25 bg-[#0B0B0F] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-base font-bold text-white">
              <Mail className="h-5 w-5 text-cyan-400" />
              <h2>
                {isZh
                  ? "周刊订阅者与一键群发 (hello@indiehackers.cv)"
                  : "Newsletter Subscribers & Broadcast"}
              </h2>
              <span className="rounded-full border border-cyan-500/35 bg-cyan-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-cyan-300">
                {subscribers.length} {isZh ? "位订阅者" : "SUBSCRIBERS"}
              </span>
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              {isZh
                ? "使用已验证的品牌发信域名 hello@indiehackers.cv 给自己发预览测试，或一键群发本周项目拆解周刊。"
                : "Send a test preview to yourself or broadcast a weekly teardown issue via verified hello@indiehackers.cv."}
            </p>
          </div>
          <button
            type="button"
            onClick={loadSubscribers}
            aria-label={isZh ? "刷新订阅者列表" : "Refresh subscribers"}
            title={isZh ? "刷新订阅者列表" : "Refresh subscribers"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            value={nlSubject}
            onChange={(e) => setNlSubject(e.target.value)}
            placeholder={isZh ? "邮件标题 (Subject)" : "Email Subject"}
            className="h-10 rounded-xl border border-white/10 bg-black/50 px-3 text-base text-zinc-100 placeholder:text-xs placeholder:text-zinc-600 focus:border-cyan-500/50 focus:outline-none sm:text-xs"
          />
          <input
            type="text"
            value={nlHeadline}
            onChange={(e) => setNlHeadline(e.target.value)}
            placeholder={isZh ? "正文大标题 (Headline)" : "Headline"}
            className="h-10 rounded-xl border border-white/10 bg-black/50 px-3 text-base text-zinc-100 placeholder:text-xs placeholder:text-zinc-600 focus:border-cyan-500/50 focus:outline-none sm:text-xs"
          />
        </div>

        <textarea
          rows={4}
          value={nlBody}
          onChange={(e) => setNlBody(e.target.value)}
          placeholder={
            isZh
              ? "输入本周周刊正文（例如本周拆解的 2 个赚钱项目亮点、MRR 数据与冷启动洞察）..."
              : "Write this week's newsletter body (2 profitable projects, MRR highlights & lessons)..."
          }
          className="mt-3 w-full rounded-2xl border border-white/10 bg-black/50 p-3.5 text-base leading-relaxed text-zinc-100 placeholder:text-xs placeholder:text-zinc-600 focus:border-cyan-500/50 focus:outline-none sm:text-xs"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <input
            type="url"
            value={nlCtaUrl}
            onChange={(e) => setNlCtaUrl(e.target.value)}
            placeholder="https://indiehackers.cv/stories"
            className="h-9 flex-1 rounded-xl border border-white/10 bg-black/50 px-3 font-mono text-base text-zinc-200 focus:border-cyan-500/50 focus:outline-none sm:max-w-xs sm:text-xs"
          />

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={nlSending || nlBody.trim().length < 10}
              onClick={() => handleSendNewsletter("test")}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 text-xs font-bold text-zinc-200 hover:bg-white/10 disabled:opacity-50"
            >
              {nlSending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Mail className="h-3.5 w-3.5 text-cyan-400" />
              )}
              <span>{isZh ? "发测试信给我" : "Send Test to Me"}</span>
            </button>

            <button
              type="button"
              disabled={
                nlSending ||
                nlBody.trim().length < 10 ||
                subscribers.length === 0
              }
              onClick={() => handleSendNewsletter("broadcast")}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-cyan-400 px-4 text-xs font-bold text-zinc-950 hover:bg-cyan-300 disabled:opacity-50"
            >
              {nlSending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span>
                {isZh
                  ? `群发给 ${subscribers.length} 人`
                  : `Broadcast (${subscribers.length})`}
              </span>
            </button>
          </div>
        </div>

        {nlNotice && (
          <div
            className={cn(
              "mt-3 rounded-xl border px-3.5 py-2.5 text-xs",
              nlNotice.type === "err"
                ? "border-red-500/35 bg-red-500/10 text-red-300"
                : "border-cyan-500/35 bg-cyan-500/10 text-cyan-200"
            )}
          >
            {nlNotice.text}
          </div>
        )}
      </div>
    </div>
  );
}
