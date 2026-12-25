"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  Lock,
  XCircle,
} from "lucide-react";
import type { RoadmapGuide } from "@/data/roadmap-guides";
import { useI18n } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";

const ROADMAP_STORAGE_KEY = "ihcv_toolkit_roadmap_v1";

function parseMarkdownTable(raw: string): { headers: string[]; rows: string[][] } | null {
  const lines = raw
    .trim()
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 3) return null;
  if (!lines[0].startsWith("|") || !lines[1].includes("---")) return null;

  const splitRow = (line: string) =>
    line
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split("|")
      .map((cell) => cell.trim());

  const headers = splitRow(lines[0]);
  const rows = lines.slice(2).map(splitRow);
  if (headers.length < 2 || rows.length === 0) return null;
  return { headers, rows };
}

export function GuideDetailClient({
  guide,
  lessonNumber,
  totalLessons,
  templatesLocked = false,
  prevGuide,
  nextGuide,
}: {
  guide: RoadmapGuide;
  lessonNumber: number;
  totalLessons: number;
  templatesLocked?: boolean;
  prevGuide: { slug: string; stageLevel: string; titleZh: string; titleEn: string } | null;
  nextGuide: { slug: string; stageLevel: string; titleZh: string; titleEn: string } | null;
}) {
  const { locale } = useI18n();
  const isZh = locale === "zh";

  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [checkedCriteria, setCheckedCriteria] = useState<number[]>([]);
  const [lessonCompleted, setLessonCompleted] = useState(false);

  useEffect(() => {
    let localSteps: string[] = [];
    try {
      const raw = localStorage.getItem(ROADMAP_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          localSteps = parsed;
          setLessonCompleted(guide.taskIds.every((id) => parsed.includes(id)));
        }
      }
    } catch {
      // ignore
    }

    fetch("/api/bookmarks")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.signedIn && Array.isArray(d.bookmarks?.roadmapSteps)) {
          const merged = Array.from(
            new Set([...d.bookmarks.roadmapSteps, ...localSteps])
          );
          setLessonCompleted(guide.taskIds.every((id) => merged.includes(id)));
          try {
            localStorage.setItem(ROADMAP_STORAGE_KEY, JSON.stringify(merged));
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {});
  }, [guide.taskIds]);

  const toggleLessonComplete = () => {
    try {
      const raw = localStorage.getItem(ROADMAP_STORAGE_KEY);
      const current: string[] = raw ? JSON.parse(raw) : [];
      let next: string[];
      if (lessonCompleted) {
        next = current.filter((id) => !guide.taskIds.includes(id));
        setLessonCompleted(false);
      } else {
        const set = new Set([...current, ...guide.taskIds]);
        next = Array.from(set);
        setLessonCompleted(true);
      }
      localStorage.setItem(ROADMAP_STORAGE_KEY, JSON.stringify(next));
      fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roadmapSteps: next }),
      }).catch(() => {});
    } catch {
      setLessonCompleted((v) => !v);
    }
  };

  const toggleCriterion = (idx: number) => {
    setCheckedCriteria((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  const askAgentForLesson = () => {
    const title = isZh ? guide.title.zh : guide.title.en;
    const prompt = isZh
      ? `我正在学习「${guide.stageLevel} · ${title}」，请帮我把这一课落地到我的具体项目上：先问我 2 个关键问题，然后直接给出针对我的实操建议与避坑提醒。`
      : `I'm studying "${guide.stageLevel} · ${title}". Help me apply this lesson to my product: give me a concrete execution checklist and pitfalls to watch out for.`;
    window.dispatchEvent(
      new CustomEvent("ihcv:open-agent", { detail: { prompt } })
    );
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      {/* Top Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/launch"
          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 transition-colors hover:border-emerald-500/40 hover:text-zinc-950 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{isZh ? "返回 6 阶段成长路线" : "Back to 6-Stage Roadmap"}</span>
        </Link>

        <div className="flex items-center gap-2 font-mono text-[11px] text-zinc-500">
          <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-bold text-emerald-700 dark:text-emerald-300">
            {guide.stageLevel}
          </span>
          <span>
            {isZh
              ? `第 ${lessonNumber} / ${totalLessons} 课`
              : `Lesson ${lessonNumber} of ${totalLessons}`}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {guide.readTimeMin} min
          </span>
        </div>
      </div>

      {/* Hero Title */}
      <header className="mt-6">
        <div className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
          <BookOpen className="h-3.5 w-3.5" />
          <span>{isZh ? guide.stageBadge.zh : guide.stageBadge.en}</span>
        </div>
        <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-zinc-950 sm:text-4xl sm:leading-tight dark:text-white">
          {isZh ? guide.title.zh : guide.title.en}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-zinc-400">
          {isZh ? guide.subtitle.zh : guide.subtitle.en}
        </p>

        {/* Key Metrics Strip */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {guide.keyMetrics.map((m) => (
            <div
              key={m.value}
              className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-white/[0.08] dark:bg-[#0B0B0F]"
            >
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                {isZh ? m.label.zh : m.label.en}
              </div>
              <div className="mt-1 font-mono text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                {m.value}
              </div>
            </div>
          ))}
        </div>
      </header>

      {/* Why 90% Beginners Fail */}
      <section className="mt-8 rounded-3xl border border-amber-500/30 bg-amber-500/[0.07] p-5 sm:p-6">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
          <AlertTriangle className="h-4 w-4 text-amber-500" />
          <span>
            {isZh ? "为什么 90% 新手会死在这一步？" : "Why 90% of Beginners Fail Here"}
          </span>
        </div>
        <p className="mt-2.5 text-sm leading-relaxed text-amber-950/90 dark:text-amber-100/90">
          {isZh ? guide.whyBeginnersFail.zh : guide.whyBeginnersFail.en}
        </p>
      </section>

      {/* Step-by-Step Practical Sections */}
      <div className="mt-8 space-y-6">
        {guide.sections.map((sec, idx) => (
          <section
            key={idx}
            className="rounded-3xl border border-zinc-200 bg-white p-6 dark:border-white/[0.08] dark:bg-[#0B0B0F]"
          >
            <h2 className="text-lg font-bold text-zinc-950 dark:text-white">
              {isZh ? sec.heading.zh : sec.heading.en}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
              {isZh ? sec.body.zh : sec.body.en}
            </p>
            {sec.bullets && sec.bullets.length > 0 && (
              <ul className="mt-4 space-y-2.5">
                {sec.bullets.map((b, bIdx) => (
                  <li
                    key={bIdx}
                    className="flex items-start gap-2.5 rounded-xl bg-zinc-50 px-3.5 py-2.5 text-xs leading-relaxed text-zinc-800 dark:bg-white/[0.03] dark:text-zinc-200"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    <span>{isZh ? b.zh : b.en}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      {/* Good vs Bad Real Comparison */}
      <section className="mt-8">
        <h2 className="mb-3 font-mono text-xs font-bold uppercase tracking-wider text-zinc-500">
          {isZh ? "真实正反案例对比" : "Good vs. Bad Real Examples"}
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-3xl border border-rose-500/30 bg-rose-500/[0.05] p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-rose-700 dark:text-rose-300">
              <XCircle className="h-4 w-4 shrink-0 text-rose-500" />
              <span>
                {(isZh
                  ? guide.comparison.badTitle.zh
                  : guide.comparison.badTitle.en
                ).replace(/^[❌✅✗✓]\s*/, "")}
              </span>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
              {isZh ? guide.comparison.badBody.zh : guide.comparison.badBody.en}
            </p>
          </div>

          <div className="rounded-3xl border border-emerald-500/35 bg-emerald-500/[0.06] p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
              <span>
                {(isZh
                  ? guide.comparison.goodTitle.zh
                  : guide.comparison.goodTitle.en
                ).replace(/^[❌✅✗✓]\s*/, "")}
              </span>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-zinc-800 dark:text-zinc-200">
              {isZh ? guide.comparison.goodBody.zh : guide.comparison.goodBody.en}
            </p>
          </div>
        </div>
      </section>

      {/* Copy-Paste Templates / Code */}
      {guide.templates.length > 0 && (
        <section className="mt-8 space-y-4">
          <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-500">
            {isZh ? "直接能抄作业的模板 / 代码" : "Copy-Paste Homework Pack"}
          </h2>
          {guide.templates.map((tpl, idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-3xl border border-zinc-200 bg-zinc-950 text-zinc-100 dark:border-white/15"
            >
              <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-white/[0.04] px-4 py-2.5">
                <span className="text-xs font-semibold text-zinc-200">
                  {isZh ? tpl.title.zh : tpl.title.en}
                </span>
                {templatesLocked ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                    <Lock className="h-3 w-3" />
                    <span>PRO TEMPLATE</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(tpl.content);
                      setCopiedIdx(idx);
                      setTimeout(() => setCopiedIdx(null), 1800);
                    }}
                    aria-label={isZh ? "复制代码或模板" : "Copy template"}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-white transition-colors hover:bg-white/20"
                  >
                    {copiedIdx === idx ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {copiedIdx === idx
                        ? isZh
                          ? "已复制"
                          : "Copied"
                        : isZh
                          ? "一键复制"
                          : "Copy"}
                    </span>
                  </button>
                )}
              </div>
              {templatesLocked ? (
                <div className="p-5">
                  <pre className="select-none overflow-hidden text-xs leading-relaxed text-zinc-400 blur-[3px] opacity-70">
                    {tpl.content.split("\n").slice(0, 3).join("\n") + "\n/* ... Pro Template Locked ... */"}
                  </pre>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/[0.08] px-4 py-3">
                    <div className="flex items-center gap-2 text-xs text-amber-800 dark:text-amber-200">
                      <Crown className="h-4 w-4 shrink-0 text-amber-500 dark:text-amber-400" />
                      <span>
                        {isZh
                          ? "Lv.3–Lv.6 高阶实战代码与 SOP 模板包仅限 Pro 会员一键复制（正文永久免费阅读）"
                          : "Lv.3–Lv.6 copy-paste code & SOP templates are unlocked with Pro (lesson reading is free forever)"}
                      </span>
                    </div>
                    <Link
                      href="/pricing"
                      className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl bg-amber-400 px-3.5 font-mono text-[11px] font-bold text-zinc-950 hover:bg-amber-300"
                    >
                      <span>{isZh ? "$29/年 或 $39 终身解锁" : "Unlock · $29/yr or $39"}</span>
                    </Link>
                  </div>
                </div>
              ) : (() => {
                const table =
                  tpl.lang === "markdown" ? parseMarkdownTable(tpl.content) : null;
                if (table) {
                  return (
                    <div className="overflow-x-auto bg-white p-3 text-zinc-900 dark:bg-[#0D0D12] dark:text-zinc-100">
                      <table className="w-full min-w-[560px] border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-zinc-200 bg-zinc-50 dark:border-white/10 dark:bg-white/[0.04]">
                            {table.headers.map((h, hIdx) => (
                              <th
                                key={hIdx}
                                className="px-3 py-2.5 font-mono text-[11px] font-bold text-zinc-700 dark:text-emerald-300"
                              >
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-200/70 dark:divide-white/[0.07]">
                          {table.rows.map((row, rIdx) => (
                            <tr
                              key={rIdx}
                              className="transition-colors hover:bg-zinc-50/80 dark:hover:bg-white/[0.02]"
                            >
                              {table.headers.map((_, cIdx) => (
                                <td
                                  key={cIdx}
                                  className="px-3 py-2.5 text-zinc-700 dark:text-zinc-300"
                                >
                                  {row[cIdx] || (
                                    <span className="text-zinc-400 dark:text-zinc-600">—</span>
                                  )}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                }
                return (
                  <pre className="overflow-x-auto bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-emerald-200/95 dark:bg-[#09090D]">
                    {tpl.content}
                  </pre>
                );
              })()}
            </div>
          ))}
        </section>
      )}

      {/* Interactive Pass Checklist + Complete Lesson Sync */}
      <section className="mt-8 rounded-3xl border border-emerald-500/30 bg-white p-6 dark:bg-[#0B0B0F]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-zinc-950 dark:text-white">
              {isZh ? "本课通关验收清单" : "Lesson Pass Checklist"}
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              {isZh
                ? "确认做到以下指标后，标记本课完成将自动同步到 6 阶段总进度条。"
                : "Mark this lesson complete to sync directly with your 6-stage roadmap progress."}
            </p>
          </div>
          <button
            type="button"
            onClick={toggleLessonComplete}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-bold transition-colors",
              lessonCompleted
                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                : "bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
            )}
          >
            <Check className="h-4 w-4" />
            <span>
              {lessonCompleted
                ? isZh
                  ? "本课已通关（已同步进度）"
                  : "Lesson Completed"
                : isZh
                  ? "标记本课已完成"
                  : "Mark Lesson Complete"}
            </span>
          </button>
        </div>

        <ul className="mt-4 space-y-2">
          {guide.passChecklist.map((item, idx) => {
            const done = checkedCriteria.includes(idx) || lessonCompleted;
            return (
              <li key={idx}>
                <button
                  type="button"
                  onClick={() => toggleCriterion(idx)}
                  className="flex w-full items-start gap-2.5 rounded-xl border border-zinc-200/80 bg-zinc-50/70 px-3.5 py-2.5 text-left text-xs transition-colors hover:border-emerald-500/40 dark:border-white/[0.08] dark:bg-white/[0.02]"
                >
                  <span
                    className={cn(
                      "mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                      done
                        ? "border-emerald-500 bg-emerald-500 text-zinc-950"
                        : "border-zinc-300 dark:border-white/25"
                    )}
                  >
                    {done && <Check className="h-3 w-3 stroke-[3]" />}
                  </span>
                  <span
                    className={cn(
                      done
                        ? "text-emerald-700 line-through opacity-80 dark:text-emerald-300"
                        : "text-zinc-800 dark:text-zinc-200"
                    )}
                  >
                    {isZh ? item.zh : item.en}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        {/* Action Row: Ask Agent + Related In-Site Tool */}
        <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-zinc-200 pt-4 dark:border-white/10">
          <button
            type="button"
            onClick={askAgentForLesson}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-zinc-950 px-4 text-xs font-bold text-white transition-colors hover:bg-zinc-800 dark:bg-white/10 dark:hover:bg-white/15"
          >
            <Bot className="h-4 w-4 text-emerald-400" />
            <span>
              {isZh ? "让独立开发 Agent 1v1 辅导本课" : "Ask Indie Agent to Coach This Lesson"}
            </span>
          </button>

          {guide.relatedAction && (
            <Link
              href={guide.relatedAction.href}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-500/20 dark:text-emerald-300"
            >
              <span>
                {isZh ? guide.relatedAction.label.zh : guide.relatedAction.label.en}
              </span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </section>

      {/* Prev / Next Lesson Navigation */}
      <nav className="mt-8 grid gap-3 sm:grid-cols-2">
        {prevGuide ? (
          <Link
            href={`/launch/guides/${prevGuide.slug}`}
            className="group flex flex-col rounded-2xl border border-zinc-200 bg-white p-4 transition-colors hover:border-emerald-500/40 dark:border-white/[0.08] dark:bg-[#0B0B0F]"
          >
            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-zinc-500">
              <ArrowLeft className="h-3 w-3" />
              {isZh ? `上一课 · ${prevGuide.stageLevel}` : `Previous · ${prevGuide.stageLevel}`}
            </span>
            <span className="mt-1 line-clamp-1 text-xs font-bold text-zinc-900 group-hover:text-emerald-600 dark:text-zinc-100 dark:group-hover:text-emerald-400">
              {isZh ? prevGuide.titleZh : prevGuide.titleEn}
            </span>
          </Link>
        ) : (
          <div />
        )}

        {nextGuide ? (
          <Link
            href={`/launch/guides/${nextGuide.slug}`}
            className="group flex flex-col items-end rounded-2xl border border-zinc-200 bg-white p-4 text-right transition-colors hover:border-emerald-500/40 dark:border-white/[0.08] dark:bg-[#0B0B0F]"
          >
            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-zinc-500">
              {isZh ? `下一课 · ${nextGuide.stageLevel}` : `Next · ${nextGuide.stageLevel}`}
              <ArrowRight className="h-3 w-3" />
            </span>
            <span className="mt-1 line-clamp-1 text-xs font-bold text-zinc-900 group-hover:text-emerald-600 dark:text-zinc-100 dark:group-hover:text-emerald-400">
              {isZh ? nextGuide.titleZh : nextGuide.titleEn}
            </span>
          </Link>
        ) : (
          <Link
            href="/dashboard"
            className="group flex flex-col items-end rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4 text-right transition-colors hover:bg-emerald-500/15"
          >
            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
              {isZh
                ? `全部 ${totalLessons} 课已学完`
                : `All ${totalLessons} Lessons Complete`}
              <ArrowRight className="h-3 w-3" />
            </span>
            <span className="mt-1 text-xs font-bold text-zinc-950 dark:text-white">
              {isZh ? "去工作台发布你的验真 CV →" : "Launch Your Verified CV →"}
            </span>
          </Link>
        )}
      </nav>
    </div>
  );
}
