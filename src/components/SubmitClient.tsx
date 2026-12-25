"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Loader2,
  Send,
  Sparkles,
  Users,
} from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { slugifyUsername } from "@/lib/utils";

export function SubmitClient({
  compact = false,
  onClose,
}: {
  compact?: boolean;
  onClose?: () => void;
} = {}) {
  const { locale } = useI18n();
  const isZh = locale === "zh";

  const [makerName, setMakerName] = useState("");
  const [username, setUsername] = useState("");
  const [website, setWebsite] = useState("");
  const [xHandle, setXHandle] = useState("");
  const [githubHandle, setGithubHandle] = useState("");
  const [mrrEstimate, setMrrEstimate] = useState("");
  const [storyPitch, setStoryPitch] = useState("");
  const [submittedBy, setSubmittedBy] = useState("");
  const [companyFax, setCompanyFax] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          makerName,
          username: username || slugifyUsername(makerName),
          website: website || undefined,
          xHandle: xHandle || undefined,
          githubHandle: githubHandle || undefined,
          mrrEstimate: mrrEstimate || undefined,
          storyPitch,
          submittedBy: submittedBy || undefined,
          companyFax: companyFax || undefined,
          locale,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Submission failed.");
      } else {
        setSubmitted(true);
      }
    } catch {
      setError(isZh ? "网络异常，请稍后重试。" : "Network error submitting.");
    } finally {
      setSubmitting(false);
    }
  };

  const fieldClass =
    "mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none dark:border-white/10 dark:bg-black/50 dark:text-zinc-100 dark:placeholder:text-zinc-600";

  if (submitted) {
    return (
      <div className={compact ? "py-6 text-center" : "mx-auto max-w-xl px-4 py-20 text-center"}>
        <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-500">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <h2 className="mt-5 text-xl font-extrabold text-zinc-950 sm:text-2xl dark:text-white">
          {isZh ? "已进入编辑选题队列！" : "Nomination Received!"}
        </h2>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          {isZh
            ? `我们已收到关于 ${makerName} 的提名。编辑仅挑选具备真实收入（MRR）或可复盘增长数据的项目撰写双语拆解；如果你想立即上线专属主页与产品卡片，请直接免费认领你的 Maker CV。`
            : `We received your nomination for ${makerName}. Editorial stories only feature makers with real revenue or verifiable growth lessons. Want an instant public page for your product today? Claim your free Maker CV below.`}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/dashboard"
            onClick={onClose}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-500 px-5 text-xs font-bold text-zinc-950 hover:bg-emerald-400"
          >
            <span>
              {isZh ? "免费认领 Maker CV（即时上线）" : "Claim Free Maker CV (Instant)"}
            </span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/pricing"
            onClick={onClose}
            className="inline-flex h-10 items-center rounded-xl border border-zinc-200 bg-zinc-50 px-4 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-white/15 dark:bg-white/5 dark:text-zinc-200 dark:hover:bg-white/10"
          >
            {isZh ? "首页 Sponsor 精选曝光" : "Homepage Sponsor Slot"}
          </Link>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 items-center rounded-xl px-3 text-xs font-medium text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
            >
              {isZh ? "关闭" : "Close"}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={compact ? "" : "mx-auto max-w-3xl px-4 py-12 sm:px-6"}>
      {!compact && (
        <div className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <Users className="h-3.5 w-3.5" />
            <span>
              {isZh ? "赚钱案例提名 · 编辑精选" : "Editorial Founder Nominations"}
            </span>
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-zinc-950 sm:text-4xl dark:text-white">
            {isZh
              ? "提名有真实收入的独立开发者故事"
              : "Nominate a Profitable Indie Maker Story"}
          </h1>
          <p className="mx-auto mt-2.5 max-w-xl text-sm text-zinc-600 dark:text-zinc-400">
            {isZh
              ? "认识有真实收入（MRR）或公开增长复盘的独立开发者？欢迎提名进入深度拆解队列。"
              : "Know a solo founder with real revenue or transparent Build-in-Public growth lessons? Nominate them for an editorial teardown."}
          </p>
        </div>
      )}

      <div
        className={
          compact
            ? "mb-4 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] p-3.5 text-xs"
            : "mt-6 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] p-4 text-xs sm:p-5"
        }
      >
        <p className="font-semibold text-zinc-900 dark:text-zinc-100">
          {isZh
            ? "投稿须知：本表单仅收录具备真实收入 / 增长复盘的案例（纯工具宣传或刷外链不予通过）。"
            : "Editorial policy: This queue only selects makers with real revenue or growth data (pure backlink / directory blasts are declined)."}
        </p>
        <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
          <Link
            href="/dashboard"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 font-bold text-zinc-950 hover:bg-emerald-400"
          >
            <span>
              {isZh
                ? "想立刻展示你的产品？免费认领 Maker CV →"
                : "Want instant product visibility? Claim Free Maker CV →"}
            </span>
          </Link>
          <Link
            href="/pricing"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-300/80 bg-white/80 px-3 py-1.5 font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-white/15 dark:bg-white/5 dark:text-zinc-200 dark:hover:bg-white/10"
          >
            <span>
              {isZh
                ? "获取首页置顶 + DoFollow 外链 →"
                : "Homepage Sponsor + DoFollow Backlink →"}
            </span>
          </Link>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className={
          compact
            ? ""
            : "mt-6 rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8 dark:border-white/[0.08] dark:bg-[#0B0B0F]"
        }
      >
        {/* Honeypot field: hidden from human visitors & assistive tech */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
        >
          <label htmlFor="ih-company-fax">Company Fax</label>
          <input
            id="ih-company-fax"
            name="company_fax"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={companyFax}
            onChange={(e) => setCompanyFax(e.target.value)}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              {isZh ? "开发者姓名 / 昵称 *" : "Maker Name *"}
            </label>
            <input
              type="text"
              required
              value={makerName}
              onChange={(e) => {
                setMakerName(e.target.value);
                if (!username) {
                  setUsername(slugifyUsername(e.target.value));
                }
              }}
              placeholder={isZh ? "例如：Pieter Levels / 某中文独立开发者" : "e.g. Marc Lou"}
              className={fieldClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              {isZh ? "建议短链 Handle *" : "Suggested Handle *"}
            </label>
            <div className="mt-1.5 flex items-center rounded-xl border border-zinc-200 bg-white px-3 dark:border-white/10 dark:bg-black/50">
              <span className="font-mono text-xs text-zinc-400">
                indiehackers.cv/
              </span>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(slugifyUsername(e.target.value))}
                placeholder="marclou"
                className="h-10 w-full bg-transparent font-mono text-sm font-semibold text-emerald-600 focus:outline-none dark:text-emerald-300"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              {isZh ? "代表产品 / 个人官网" : "Main Product / Website"}
            </label>
            <input
              type="url"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://..."
              className={fieldClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              {isZh ? "公开月收入估算 (MRR)" : "Public MRR / Milestone"}
            </label>
            <input
              type="text"
              value={mrrEstimate}
              onChange={(e) => setMrrEstimate(e.target.value)}
              placeholder={isZh ? "例如：$15k/mo 或 刚赚到第一笔 $100" : "e.g. $15k/mo or First $100"}
              className={fieldClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              X (Twitter) Handle
            </label>
            <input
              type="text"
              value={xHandle}
              onChange={(e) => setXHandle(e.target.value.replace(/^@/, ""))}
              placeholder="username"
              className={fieldClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              GitHub Handle
            </label>
            <input
              type="text"
              value={githubHandle}
              onChange={(e) =>
                setGithubHandle(e.target.value.replace(/^@/, ""))
              }
              placeholder="username"
              className={fieldClass}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              {isZh
                ? "为什么值得推荐？核心产品与增长亮点 *"
                : "Why feature this maker? Products & growth highlights *"}
            </label>
            <textarea
              required
              rows={4}
              value={storyPitch}
              onChange={(e) => setStoryPitch(e.target.value)}
              placeholder={
                isZh
                  ? "简单聊聊 TA 做了哪些产品、怎么赚到第一笔收入，或者有哪些特别值得新手学习的增长打法..."
                  : "Share their key products, how they made their first dollar, or what makes their growth playbook worth studying..."
              }
              className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white p-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none dark:border-white/10 dark:bg-black/50 dark:text-zinc-100 dark:placeholder:text-zinc-600"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              {isZh ? "你的联系方式或 X Handle（选填）" : "Your X Handle or Email (optional)"}
            </label>
            <input
              type="text"
              value={submittedBy}
              onChange={(e) => setSubmittedBy(e.target.value)}
              placeholder="@you"
              className={fieldClass}
            />
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs font-medium text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p className="inline-flex items-center gap-1.5 text-xs text-zinc-500">
            <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
            <span>
              {isZh
                ? "想立刻生成自己的 Bento CV？"
                : "Want your own Bento CV right now?"}{" "}
              <Link
                href="/dashboard"
                className="font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
              >
                {isZh ? "直接去创作者工作台 →" : "Open Maker Studio →"}
              </Link>
            </span>
          </p>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-500 px-6 text-xs font-bold text-zinc-950 shadow-[0_0_20px_rgba(16,185,129,0.28)] transition-colors hover:bg-emerald-400 disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            <span>{isZh ? "提交推荐" : "Submit Nomination"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
