"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Cpu,
  ExternalLink,
  Flame,
  Globe,
  Megaphone,
  Palette,
  Search,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Terminal,
  Trophy,
  Wrench,
} from "lucide-react";
import {
  AI_COST_RULES,
  CHANNEL_PLAYBOOK,
  IOS_INDIE_PLAYBOOK,
  PAYMENT_COMPARISON,
  RISK_OPS_PLAYBOOK,
  ROADMAP_STAGES,
  TOOLKIT_ITEMS,
  type ToolkitCategory,
} from "@/data/indie-toolkit";
import { ROADMAP_TASK_SOPS } from "@/data/roadmap-sops";
import { getGuideSlugForTask } from "@/data/roadmap-guides-index";
import { cn } from "@/lib/utils";

const ROADMAP_STORAGE_KEY = "ihcv_toolkit_roadmap_v1";

type TabKey = "roadmap" | "stack" | "directories" | "copy" | "poster";

interface TaskQuickAction {
  tab?: TabKey;
  href?: string;
  external?: boolean;
  labelZh: string;
  labelEn: string;
}

const DEFAULT_TASK_ACTIONS: Record<string, TaskQuickAction> = {
  "val-1": { href: "/#directory", labelZh: "逛赚钱项目库", labelEn: "Browse Projects" },
  "val-2": { tab: "stack", labelZh: "看 9 大渠道详解", labelEn: "Channel Playbook" },
  "val-3": { href: "https://www.reddit.com/r/SaaS/", external: true, labelZh: "去 r/SaaS 挖痛点", labelEn: "Mine r/SaaS" },
  "val-4": { tab: "poster", labelZh: "做预约页宣传图", labelEn: "Make Waitlist Card" },
  "bld-1": { tab: "stack", labelZh: "看主力工具栈", labelEn: "View Stack" },
  "bld-2": { href: "https://ui.shadcn.com", external: true, labelZh: "打开 shadcn/ui", labelEn: "Open shadcn/ui" },
  "bld-3": { tab: "stack", labelZh: "看好用 Agent Skills", labelEn: "Browse Skills" },
  "bld-4": { tab: "stack", labelZh: "看风控与鉴权清单", labelEn: "Security Checklist" },
  "mon-1": { tab: "stack", labelZh: "看收款通道横评", labelEn: "Compare Payments" },
  "mon-2": { href: "/stories", labelZh: "看真实定价案例", labelEn: "Pricing Cases" },
  "mon-3": { href: "/dashboard", labelZh: "参考工作台合规项", labelEn: "Check Studio" },
  "mon-4": { href: "https://dashboard.stripe.com/webhooks", external: true, labelZh: "Stripe Webhooks", labelEn: "Stripe Webhooks" },
  "ln-1": { tab: "stack", labelZh: "看冷启动渠道打法", labelEn: "Cold-Start Guide" },
  "ln-2": { href: "https://search.google.com/search-console", external: true, labelZh: "打开 Search Console", labelEn: "Open GSC" },
  "ln-3": { tab: "directories", labelZh: "去 60+ 导航站打卡", labelEn: "Open 60+ List" },
  "ln-4": { tab: "copy", labelZh: "生成 6 平台首发文案", labelEn: "Generate 6-Platform Copy" },
  "gr-1": { tab: "stack", labelZh: "看 SEO / ASO 指南", labelEn: "SEO & ASO Guide" },
  "gr-2": { tab: "stack", labelZh: "看 iOS 实战与提审", labelEn: "iOS Playbook" },
  "gr-3": { tab: "stack", labelZh: "看 AI 控本 5 铁律", labelEn: "AI Cost Rules" },
  "gr-4": { href: "/dashboard", labelZh: "打开周五自动战报机", labelEn: "Friday Digest" },
  "sc-1": { tab: "stack", labelZh: "看 24/7 监控与风控", labelEn: "Ops & Risk Guide" },
  "sc-2": { href: "/dashboard", labelZh: "同步 Stripe 验真 CV", labelEn: "Verify MRR CV" },
  "sc-3": { tab: "poster", labelZh: "做里程碑战报图", labelEn: "Make Milestone Card" },
  "sc-4": { href: "/for-sale", labelZh: "逛 Micro-SaaS 交易", labelEn: "Browse For-Sale" },
};

export function IndieRoadmapPanel({
  isZh,
  productName,
  onSwitchTab,
}: {
  isZh: boolean;
  productName?: string;
  onSwitchTab: (tab: TabKey) => void;
}) {
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>("val-1");
  const [copiedTaskId, setCopiedTaskId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(ROADMAP_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setCheckedIds(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  const toggleTask = (id: string) => {
    setCheckedIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id];
      try {
        localStorage.setItem(ROADMAP_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const totalTasks = useMemo(
    () => ROADMAP_STAGES.reduce((acc, s) => acc + s.tasks.length, 0),
    []
  );
  const doneCount = checkedIds.length;
  const pct = totalTasks > 0 ? Math.round((doneCount / totalTasks) * 100) : 0;

  const currentRank = useMemo(() => {
    if (pct >= 90) return isZh ? "Lv.6 独立老手" : "Lv.6 Indie Veteran";
    if (pct >= 72) return isZh ? "Lv.5 增长复利期" : "Lv.5 Compounding";
    if (pct >= 54) return isZh ? "Lv.4 冷启动实战" : "Lv.4 Launching";
    if (pct >= 36) return isZh ? "Lv.3 商业化就绪" : "Lv.3 Monetizing";
    if (pct >= 18) return isZh ? "Lv.2 极速构建者" : "Lv.2 Builder";
    return isZh ? "Lv.1 新手起航" : "Lv.1 Getting Started";
  }, [pct, isZh]);

  return (
    <div className="mt-6 space-y-5">
      {/* Progress Overview Bar */}
      <div className="rounded-3xl border border-emerald-500/25 bg-emerald-500/[0.05] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                {currentRank}
              </span>
              <span className="text-sm font-bold text-zinc-950 dark:text-white">
                {isZh
                  ? "新手 → 老手 6 阶段通关进度"
                  : "Beginner → Veteran 6-Stage Progress"}
              </span>
            </div>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
              {isZh
                ? "每完成一步打勾，自动保存在本地浏览器。走完这 6 阶段就能独立完成从想法到收美金、持续增长与退出的全闭环。"
                : "Check off each milestone as you go (saved locally). Complete all 6 stages to go from idea to USD revenue, compounding growth, and exit."}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/launch/guides/find-profitable-indie-niches"
              className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-emerald-500 px-3 text-xs font-bold text-zinc-950 transition-colors hover:bg-emerald-400"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>{isZh ? "从第 1 课开始学" : "Start Lesson 1"}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <div className="font-mono text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
              {doneCount} / {totalTasks}{" "}
              <span className="text-xs font-normal text-zinc-500">({pct}%)</span>
            </div>
          </div>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* 6 Stages Grid */}
      <div className="grid gap-4 lg:grid-cols-2">
        {ROADMAP_STAGES.map((stage) => {
          const stageDone = stage.tasks.filter((t) =>
            checkedIds.includes(t.id)
          ).length;
          const allStageDone = stageDone === stage.tasks.length;
          return (
            <div
              key={stage.id}
              className={cn(
                "flex flex-col justify-between rounded-3xl border bg-white p-5 transition-colors dark:bg-[#0B0B0F]",
                allStageDone
                  ? "border-emerald-500/40"
                  : "border-zinc-200/90 dark:border-white/[0.08]"
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                      {stage.level}
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-zinc-500">
                      {isZh ? stage.badge.zh : stage.badge.en}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] font-bold text-zinc-500">
                    {stageDone}/{stage.tasks.length}
                  </span>
                </div>

                <h3 className="mt-2.5 text-base font-bold text-zinc-950 dark:text-white">
                  {isZh ? stage.title.zh : stage.title.en}
                </h3>
                <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                  {isZh ? stage.subtitle.zh : stage.subtitle.en}
                </p>

                <ul className="mt-4 space-y-2.5">
                  {stage.tasks.map((task) => {
                    const checked = checkedIds.includes(task.id);
                    const isExpanded = expandedTaskId === task.id;
                    const guideHref = `/launch/guides/${getGuideSlugForTask(task.id)}`;
                    const quickAction: TaskQuickAction | null =
                      task.actionTab && task.actionLabel
                        ? {
                            tab: task.actionTab,
                            labelZh: task.actionLabel.zh,
                            labelEn: task.actionLabel.en,
                          }
                        : task.actionHref && task.actionLabel
                          ? {
                              href: task.actionHref,
                              labelZh: task.actionLabel.zh,
                              labelEn: task.actionLabel.en,
                            }
                          : DEFAULT_TASK_ACTIONS[task.id] || {
                              tab: "stack",
                              labelZh: "去工具箱查看",
                              labelEn: "Open Toolkit",
                            };

                    const askAgentForTask = () => {
                      const prod = productName?.trim();
                      const title = isZh ? task.title.zh : task.title.en;
                      const prompt = isZh
                        ? `我正在执行「${stage.level} ${title}」${prod && prod !== "My Micro-SaaS" ? `（产品：${prod}）` : ""}，请结合站内案例与工具箱给我 3 条可直接落地的执行步骤和避坑点。`
                        : `I'm working on "${stage.level} ${title}"${prod && prod !== "My Micro-SaaS" ? ` for "${prod}"` : ""}. Give me 3 concrete action steps and pitfalls grounded in indiehackers.cv cases & toolkit.`;
                      window.dispatchEvent(
                        new CustomEvent("ihcv:open-agent", { detail: { prompt } })
                      );
                    };

                    return (
                      <li
                        key={task.id}
                        className={cn(
                          "rounded-2xl border transition-colors",
                          checked
                            ? "border-emerald-500/35 bg-emerald-500/[0.05]"
                            : isExpanded
                              ? "border-emerald-500/40 bg-white shadow-sm dark:bg-white/[0.04]"
                              : "border-zinc-200/80 bg-zinc-50/70 hover:border-zinc-300 dark:border-white/[0.07] dark:bg-white/[0.02] dark:hover:border-white/15"
                        )}
                      >
                        <div className="flex items-start gap-2.5 p-3">
                          <button
                            type="button"
                            onClick={() => toggleTask(task.id)}
                            aria-label={isZh ? task.title.zh : task.title.en}
                            className={cn(
                              "mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors",
                              checked
                                ? "border-emerald-500 bg-emerald-500 text-zinc-950"
                                : "border-zinc-300 bg-white hover:border-emerald-500 dark:border-white/20 dark:bg-black/40"
                            )}
                          >
                            {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setExpandedTaskId(isExpanded ? null : task.id)
                            }
                            className="flex min-w-0 flex-1 items-start justify-between gap-2 text-left"
                          >
                            <div className="min-w-0">
                              <div
                                className={cn(
                                  "text-xs font-semibold leading-snug",
                                  checked
                                    ? "text-emerald-700 line-through opacity-80 dark:text-emerald-300"
                                    : "text-zinc-900 dark:text-zinc-100"
                                )}
                              >
                                {isZh ? task.title.zh : task.title.en}
                              </div>
                              {!isExpanded && (
                                <p className="mt-1 line-clamp-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                                  {isZh ? task.tip.zh : task.tip.en}
                                </p>
                              )}
                            </div>
                            <ChevronDown
                              className={cn(
                                "mt-0.5 h-4 w-4 shrink-0 text-zinc-400 transition-transform",
                                isExpanded && "rotate-180 text-emerald-500"
                              )}
                            />
                          </button>
                        </div>

                        {isExpanded && (
                          <div className="border-t border-zinc-200/70 px-3 pb-3.5 pt-3 pl-9 dark:border-white/[0.07]">
                            {(() => {
                              const sop = ROADMAP_TASK_SOPS[task.id];
                              if (!sop) {
                                return (
                                  <p className="text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-300">
                                    {isZh ? task.tip.zh : task.tip.en}
                                  </p>
                                );
                              }
                              return (
                                <div className="space-y-2.5">
                                  <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                                    {isZh ? "实操步骤（按顺序做）" : "Step-by-Step Playbook"}
                                  </div>
                                  <ol className="space-y-1.5">
                                    {sop.steps.map((step, idx) => (
                                      <li
                                        key={idx}
                                        className="flex items-start gap-2 text-[11px] leading-relaxed text-zinc-700 dark:text-zinc-300"
                                      >
                                        <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                                          {idx + 1}
                                        </span>
                                        <span>{isZh ? step.zh : step.en}</span>
                                      </li>
                                    ))}
                                  </ol>

                                  {sop.copyText && (
                                    <div className="rounded-xl border border-zinc-200 bg-zinc-100/80 p-2.5 dark:border-white/10 dark:bg-black/40">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="font-mono text-[10px] font-semibold text-zinc-500">
                                          {sop.copyLabel
                                            ? isZh
                                              ? sop.copyLabel.zh
                                              : sop.copyLabel.en
                                            : isZh
                                              ? "可直接复制的模板"
                                              : "Ready-to-Use Template"}
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            navigator.clipboard?.writeText(sop.copyText!);
                                            setCopiedTaskId(task.id);
                                            setTimeout(() => setCopiedTaskId(null), 1800);
                                          }}
                                          aria-label={isZh ? "复制模板" : "Copy template"}
                                          className="inline-flex items-center gap-1 rounded-md border border-zinc-300 bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-zinc-700 hover:border-emerald-500/50 dark:border-white/15 dark:bg-white/[0.06] dark:text-zinc-200"
                                        >
                                          {copiedTaskId === task.id ? (
                                            <Check className="h-3 w-3 text-emerald-500" />
                                          ) : (
                                            <Copy className="h-3 w-3" />
                                          )}
                                          <span>
                                            {copiedTaskId === task.id
                                              ? isZh
                                                ? "已复制"
                                                : "Copied"
                                              : isZh
                                                ? "复制"
                                                : "Copy"}
                                          </span>
                                        </button>
                                      </div>
                                      <pre className="mt-1.5 overflow-x-auto whitespace-pre-wrap break-all font-mono text-[11px] leading-relaxed text-zinc-800 dark:text-emerald-200/90">
                                        {sop.copyText}
                                      </pre>
                                    </div>
                                  )}

                                  <div className="flex items-start gap-1.5 rounded-lg bg-emerald-500/[0.07] px-2.5 py-1.5 text-[11px] text-emerald-800 dark:text-emerald-200">
                                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                                    <span>
                                      <strong className="font-semibold">
                                        {isZh ? "完成标准：" : "Done when: "}
                                      </strong>
                                      {isZh ? sop.doneCriteria.zh : sop.doneCriteria.en}
                                    </span>
                                  </div>
                                </div>
                              );
                            })()}

                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              <Link
                                href={guideHref}
                                className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-500 px-3 text-[11px] font-bold text-zinc-950 transition-colors hover:bg-emerald-400"
                              >
                                <BookOpen className="h-3 w-3" />
                                <span>
                                  {isZh ? "进入完整实操教程" : "Read Full Lesson"}
                                </span>
                                <ArrowUpRight className="h-3 w-3" />
                              </Link>
                              {quickAction?.tab && (
                                <button
                                  type="button"
                                  onClick={() => onSwitchTab(quickAction.tab!)}
                                  className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 text-[11px] font-bold text-emerald-700 transition-colors hover:bg-emerald-500/25 dark:text-emerald-300"
                                >
                                  <span>
                                    {isZh ? quickAction.labelZh : quickAction.labelEn}
                                  </span>
                                  <ArrowUpRight className="h-3 w-3" />
                                </button>
                              )}
                              {quickAction?.href && !quickAction.external && (
                                <Link
                                  href={quickAction.href}
                                  className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 text-[11px] font-bold text-emerald-700 transition-colors hover:bg-emerald-500/25 dark:text-emerald-300"
                                >
                                  <span>
                                    {isZh ? quickAction.labelZh : quickAction.labelEn}
                                  </span>
                                  <ArrowUpRight className="h-3 w-3" />
                                </Link>
                              )}
                              {quickAction?.href && quickAction.external && (
                                <a
                                  href={quickAction.href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 text-[11px] font-bold text-emerald-700 transition-colors hover:bg-emerald-500/25 dark:text-emerald-300"
                                >
                                  <span>
                                    {isZh ? quickAction.labelZh : quickAction.labelEn}
                                  </span>
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={askAgentForTask}
                                className="inline-flex h-7 items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-[11px] font-semibold text-zinc-700 transition-colors hover:border-emerald-500/40 hover:text-zinc-950 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:text-white"
                              >
                                <Bot className="h-3 w-3 text-emerald-500" />
                                <span>
                                  {isZh ? "问 Agent 怎么落地" : "Ask Agent"}
                                </span>
                              </button>
                            </div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/[0.06] px-3 py-2 text-[11px] text-amber-800 dark:text-amber-200">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                <span>{isZh ? stage.pitfall.zh : stage.pitfall.en}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function IndieStackPanel({ isZh }: { isZh: boolean }) {
  const [cat, setCat] = useState<"all" | ToolkitCategory>("all");
  const [sortBy, setSortBy] = useState<"top" | "newest">("top");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedInstallId, setCopiedInstallId] = useState<string | null>(null);
  const [allItems, setAllItems] = useState<
    Array<
      (typeof TOOLKIT_ITEMS)[number] & {
        isAiCurated?: boolean;
        stars?: number;
        source?: string;
        addedAt?: string;
      }
    >
  >(TOOLKIT_ITEMS);
  const [curatedCount, setCuratedCount] = useState(0);

  useEffect(() => {
    fetch("/api/toolkit")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.items) && data.items.length > 0) {
          setAllItems(data.items);
          setCuratedCount(Number(data.curatedCount || 0));
        }
      })
      .catch(() => {});
  }, []);

  const countByCat = useMemo(() => {
    const counts: Record<string, number> = { all: allItems.length };
    for (const item of allItems) {
      counts[item.category] = (counts[item.category] || 0) + 1;
    }
    return counts;
  }, [allItems]);

  const categories: {
    key: "all" | ToolkitCategory;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { key: "all", label: isZh ? `全部 Top 榜 (${countByCat.all || 0})` : `All Top (${countByCat.all || 0})`, icon: Trophy },
    { key: "skills", label: isZh ? `好用 Skills & MCP (${countByCat.skills || 0})` : `Skills & MCP (${countByCat.skills || 0})`, icon: Sparkles },
    { key: "design", label: isZh ? `UI 与组件库 (${countByCat.design || 0})` : `Design & UI (${countByCat.design || 0})`, icon: Palette },
    { key: "global", label: isZh ? `出海与收款 (${countByCat.global || 0})` : `Global & Payments (${countByCat.global || 0})`, icon: Globe },
    { key: "ios", label: isZh ? `iOS 独立开发 (${countByCat.ios || 0})` : `iOS Indie (${countByCat.ios || 0})`, icon: Smartphone },
    { key: "ai_cost", label: isZh ? `AI API 与控本 (${countByCat.ai_cost || 0})` : `AI & Cost (${countByCat.ai_cost || 0})`, icon: Cpu },
    { key: "ops_risk", label: isZh ? `监控与风控 (${countByCat.ops_risk || 0})` : `Ops & Risk (${countByCat.ops_risk || 0})`, icon: ShieldAlert },
    { key: "channels", label: isZh ? "推广渠道详解 (9)" : "Growth Channels (9)", icon: Megaphone },
  ];

  const [channelRegion, setChannelRegion] = useState<"all" | "global" | "cn">("all");

  const filteredChannels = useMemo(
    () =>
      channelRegion === "all"
        ? CHANNEL_PLAYBOOK
        : CHANNEL_PLAYBOOK.filter((c) => c.region === channelRegion),
    [channelRegion]
  );

  const filteredItems = useMemo(() => {
    if (cat === "channels") return [];
    const base =
      cat === "all"
        ? allItems
        : allItems.filter((item) => item.category === cat);

    const q = searchQuery.trim().toLowerCase();
    const matched = q
      ? base.filter((item) =>
          [
            item.name,
            item.badge.en,
            item.badge.zh,
            item.summary.en,
            item.summary.zh,
            item.installCmd || "",
          ]
            .join(" ")
            .toLowerCase()
            .includes(q)
        )
      : base;

    return [...matched].sort((a, b) => {
      if (sortBy === "newest") {
        const aNew = a.isAiCurated ? 1 : 0;
        const bNew = b.isAiCurated ? 1 : 0;
        if (aNew !== bNew) return bNew - aNew;
      }
      const scoreA = a.popularityScore ?? (a.stars ? a.stars * 2 : 10000);
      const scoreB = b.popularityScore ?? (b.stars ? b.stars * 2 : 10000);
      return scoreB - scoreA;
    });
  }, [cat, allItems, searchQuery, sortBy]);

  return (
    <div className="mt-6 space-y-5">
      {/* Live AI Auto-Curation Status Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.05] px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-200">
          <Bot className="h-4 w-4 shrink-0 text-emerald-500" />
          <span>
            {isZh
              ? "全部单品独立建卡并按热度 Top 排行；每日 09:00 AI 自动从 GitHub / HN 拉取最新 Skills、MCP 与独立开发工具入库。"
              : "Every tool & Skill ranked 1-per-card by popularity; AI auto-curates fresh picks from GitHub & HN daily."}
          </span>
        </div>
        <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
          {isZh
            ? `共 ${allItems.length} 款${curatedCount > 0 ? ` · 含 ${curatedCount} 款 AI 新增` : ""}`
            : `${allItems.length} Tools${curatedCount > 0 ? ` · ${curatedCount} AI-Curated` : ""}`}
        </span>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2">
        {categories.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setCat(key)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all",
              cat === key
                ? "bg-zinc-950 text-white dark:bg-emerald-400 dark:text-zinc-950"
                : "border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-950 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-400 dark:hover:border-white/20 dark:hover:text-white"
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Search & Sort Controls Bar */}
      {cat !== "channels" && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[220px] flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isZh
                  ? "搜索工具、Skill、MCP 或安装命令（如 Playwright / shadcn / DeepSeek）..."
                  : "Filter tools, Skills, MCPs or install commands..."
              }
              className="h-9 w-full rounded-xl border border-zinc-200 bg-white pl-9 pr-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-100 dark:placeholder:text-zinc-500"
            />
          </div>

          <div className="inline-flex rounded-xl border border-zinc-200 bg-white p-0.5 text-[11px] font-semibold dark:border-white/10 dark:bg-white/[0.03]">
            <button
              type="button"
              onClick={() => setSortBy("top")}
              className={cn(
                "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition-colors",
                sortBy === "top"
                  ? "bg-zinc-950 text-white dark:bg-emerald-400 dark:text-zinc-950"
                  : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
              )}
            >
              <Flame className="h-3 w-3" />
              <span>{isZh ? "Top 热度排行" : "Top Ranked"}</span>
            </button>
            <button
              type="button"
              onClick={() => setSortBy("newest")}
              className={cn(
                "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition-colors",
                sortBy === "newest"
                  ? "bg-zinc-950 text-white dark:bg-emerald-400 dark:text-zinc-950"
                  : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
              )}
            >
              <Sparkles className="h-3 w-3" />
              <span>{isZh ? "AI 新收录优先" : "AI New First"}</span>
            </button>
          </div>
        </div>
      )}

      {/* Growth & Launch Channels Playbook (Global + Chinese) */}
      {(cat === "all" || cat === "channels") && (
        <div className="rounded-3xl border border-emerald-500/25 bg-white p-5 dark:border-emerald-500/20 dark:bg-[#0B0B0F]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-emerald-500" />
                <h3 className="text-sm font-bold text-zinc-950 dark:text-white">
                  {isZh
                    ? "海内外核心推广渠道实战手册（玩法 + 避坑 + 节奏）"
                    : "Global & Chinese Distribution Channels Playbook"}
                </h3>
              </div>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                {isZh
                  ? "每个平台社区文化完全不同，按渠道对症下药，既拿精准用户又不踩封号红线。"
                  : "Every community has its own rules — match your product to the right channel and avoid instant bans."}
              </p>
            </div>
            <div className="inline-flex rounded-xl border border-zinc-200 bg-zinc-50 p-0.5 text-[11px] font-semibold dark:border-white/10 dark:bg-white/[0.04]">
              {(
                [
                  ["all", isZh ? "全部 (9)" : "All (9)"],
                  ["global", isZh ? "海外渠道 (5)" : "Global (5)"],
                  ["cn", isZh ? "中文渠道 (4)" : "Chinese (4)"],
                ] as const
              ).map(([rk, rl]) => (
                <button
                  key={rk}
                  type="button"
                  onClick={() => setChannelRegion(rk)}
                  className={cn(
                    "rounded-lg px-2.5 py-1 transition-colors",
                    channelRegion === rk
                      ? "bg-zinc-950 text-white dark:bg-emerald-400 dark:text-zinc-950"
                      : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                  )}
                >
                  {rl}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 grid gap-3.5 md:grid-cols-2">
            {filteredChannels.map((ch) => (
              <div
                key={ch.id}
                className="flex flex-col justify-between rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-white/[0.08] dark:bg-white/[0.02]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-zinc-950 dark:text-white">
                          {ch.name}
                        </h4>
                        <span
                          className={cn(
                            "rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold",
                            ch.region === "global"
                              ? "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300"
                              : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          )}
                        >
                          {ch.region === "global"
                            ? isZh
                              ? "出海"
                              : "Global"
                            : isZh
                              ? "中文"
                              : "CN"}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                        {isZh ? "适合：" : "Best for: "}
                        {isZh ? ch.bestFor.zh : ch.bestFor.en}
                      </p>
                    </div>
                    <a
                      href={ch.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${ch.name}`}
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 hover:border-emerald-500/40 hover:text-emerald-500 dark:border-white/10 dark:text-zinc-400"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-zinc-700 dark:text-zinc-200">
                    <strong className="font-semibold text-emerald-600 dark:text-emerald-400">
                      {isZh ? "怎么玩：" : "Playbook: "}
                    </strong>
                    {isZh ? ch.playbook.zh : ch.playbook.en}
                  </p>
                </div>

                <div className="mt-3 space-y-1.5 border-t border-zinc-200/70 pt-2.5 text-[11px] dark:border-white/[0.07]">
                  <div className="text-amber-700 dark:text-amber-300">
                    <strong className="font-semibold">
                      {isZh ? "避坑：" : "Avoid: "}
                    </strong>
                    {isZh ? ch.avoid.zh : ch.avoid.en}
                  </div>
                  <div className="font-mono text-[10px] text-zinc-500">
                    {isZh ? "建议节奏：" : "Cadence: "}
                    {isZh ? ch.cadence.zh : ch.cadence.en}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Curated Tool & Skill Cards */}
      {filteredItems.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
        {filteredItems.map((item, idx) => {
          const rank = idx + 1;
          const rankBadgeClass =
            rank === 1
              ? "bg-amber-400 text-zinc-950 shadow-[0_0_12px_rgba(251,191,36,0.35)]"
              : rank === 2
                ? "bg-zinc-300 text-zinc-950 dark:bg-zinc-300 dark:text-zinc-950"
                : rank === 3
                  ? "bg-amber-700/80 text-white"
                  : "border border-zinc-200 bg-zinc-100 text-zinc-600 dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-400";
          const metricText =
            item.popularityLabel ||
            (item.stars && item.stars > 0
              ? `★ ${item.stars >= 1000 ? `${(item.stars / 1000).toFixed(1)}k` : item.stars}`
              : null);

          return (
            <div
              key={item.id}
              className={cn(
                "flex flex-col justify-between rounded-3xl border bg-white p-5 transition-colors hover:border-emerald-500/40 dark:bg-[#0B0B0F]",
                rank <= 3
                  ? "border-amber-500/25 dark:border-amber-500/20"
                  : "border-zinc-200/90 dark:border-white/[0.08]"
              )}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span
                      className={cn(
                        "mt-0.5 inline-flex h-6 min-w-[28px] shrink-0 items-center justify-center rounded-lg px-1.5 font-mono text-[10px] font-black",
                        rankBadgeClass
                      )}
                    >
                      {rank <= 3 ? `TOP ${rank}` : `#${rank}`}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-sm font-bold text-zinc-950 dark:text-white">
                          {item.name}
                        </h3>
                        {item.isAiCurated && (
                          <span className="rounded-md bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-700 dark:text-amber-300">
                            AI NEW
                          </span>
                        )}
                        <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                          {isZh ? item.badge.zh : item.badge.en}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px] text-zinc-500">
                        {metricText && (
                          <span className="font-semibold text-amber-600 dark:text-amber-400">
                            {metricText}
                          </span>
                        )}
                        <span>· {isZh ? item.freeTier.zh : item.freeTier.en}</span>
                      </div>
                    </div>
                  </div>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${item.name}`}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-zinc-200 text-zinc-500 hover:border-emerald-500/40 hover:text-emerald-500 dark:border-white/10 dark:text-zinc-400"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                  {isZh ? item.summary.zh : item.summary.en}
                </p>

                {item.installCmd && (
                  <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-zinc-200/80 bg-zinc-950 px-3 py-1.5 text-emerald-300 dark:border-white/10 dark:bg-black/60">
                    <div className="flex min-w-0 items-center gap-1.5 font-mono text-[11px]">
                      <Terminal className="h-3 w-3 shrink-0 text-emerald-400" />
                      <code className="truncate">{item.installCmd}</code>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(item.installCmd!);
                        setCopiedInstallId(item.id);
                        setTimeout(() => setCopiedInstallId(null), 1600);
                      }}
                      aria-label={`Copy install command for ${item.name}`}
                      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-zinc-400 hover:bg-white/10 hover:text-white"
                    >
                      {copiedInstallId === item.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                )}
              </div>
              <div className="mt-3.5 rounded-xl border border-zinc-100 bg-zinc-50 px-3 py-2 text-[11px] text-zinc-600 dark:border-white/[0.06] dark:bg-white/[0.03] dark:text-zinc-400">
                <strong className="font-semibold text-zinc-900 dark:text-zinc-200">
                  {isZh ? "实战建议：" : "Pro tip: "}
                </strong>
                {isZh ? item.whenToUse.zh : item.whenToUse.en}
              </div>
            </div>
          );
        })}
        </div>
      )}

      {/* Global Payment Rails Comparison Matrix */}
      {(cat === "all" || cat === "global") && (
        <div className="rounded-3xl border border-zinc-200/90 bg-white p-5 dark:border-white/[0.08] dark:bg-[#0B0B0F]">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-emerald-500" />
            <h3 className="text-sm font-bold text-zinc-950 dark:text-white">
              {isZh
                ? "出海收款通道横评（Web SaaS & iOS）"
                : "Global Payment Rails Comparison (Web SaaS & iOS)"}
            </h3>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-200 font-mono text-[10px] uppercase text-zinc-500 dark:border-white/10">
                  <th className="pb-2.5 pr-4">{isZh ? "平台" : "Provider"}</th>
                  <th className="pb-2.5 pr-4">{isZh ? "MoR 代缴税" : "MoR Tax"}</th>
                  <th className="pb-2.5 pr-4">{isZh ? "主体要求" : "Entity"}</th>
                  <th className="pb-2.5 pr-4">{isZh ? "参考费率" : "Fee"}</th>
                  <th className="pb-2.5">{isZh ? "最适合" : "Best For"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-white/[0.06]">
                {PAYMENT_COMPARISON.map((row) => (
                  <tr key={row.provider}>
                    <td className="py-3 pr-4 font-bold text-zinc-950 dark:text-white">
                      {row.provider}
                    </td>
                    <td className="py-3 pr-4 text-zinc-600 dark:text-zinc-300">
                      {isZh ? row.mor.zh : row.mor.en}
                    </td>
                    <td className="py-3 pr-4 text-zinc-600 dark:text-zinc-300">
                      {isZh ? row.entityNeeded.zh : row.entityNeeded.en}
                    </td>
                    <td className="py-3 pr-4 font-mono text-emerald-600 dark:text-emerald-400">
                      {row.fees}
                    </td>
                    <td className="py-3 text-zinc-600 dark:text-zinc-400">
                      {isZh ? row.bestFor.zh : row.bestFor.en}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* AI API Cost Control Playbook */}
      {(cat === "all" || cat === "ai_cost") && (
        <div className="rounded-3xl border border-cyan-500/25 bg-cyan-500/[0.04] p-5">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-cyan-500" />
            <h3 className="text-sm font-bold text-zinc-950 dark:text-white">
              {isZh
                ? "AI API 成本控制 4 条实战铁律"
                : "4 Rules for Controlling AI API Costs in Indie SaaS"}
            </h3>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {AI_COST_RULES.map((rule) => (
              <div
                key={rule.title.en}
                className="rounded-2xl border border-zinc-200/80 bg-white/80 p-3.5 dark:border-white/[0.08] dark:bg-black/40"
              >
                <div className="text-xs font-bold text-zinc-950 dark:text-white">
                  {isZh ? rule.title.zh : rule.title.en}
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {isZh ? rule.detail.zh : rule.detail.en}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Risk, Fraud, Monitoring & Anti-Burnout Playbook */}
      {(cat === "all" || cat === "ops_risk") && (
        <div className="rounded-3xl border border-amber-500/25 bg-amber-500/[0.04] p-5">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-500" />
            <h3 className="text-sm font-bold text-zinc-950 dark:text-white">
              {isZh
                ? "老手风控、监控与避坑急救包（防封号 / 防盗刷 / 防宕机 / 防倦怠）"
                : "Veteran Risk, Fraud, Monitoring & Compliance Playbook"}
            </h3>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {RISK_OPS_PLAYBOOK.map((item) => (
              <div
                key={item.title.en}
                className="rounded-2xl border border-zinc-200/80 bg-white/80 p-3.5 dark:border-white/[0.08] dark:bg-black/40"
              >
                <div className="text-xs font-bold text-zinc-950 dark:text-white">
                  {isZh ? item.title.zh : item.title.en}
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {isZh ? item.detail.zh : item.detail.en}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* iOS Indie Playbook */}
      {(cat === "all" || cat === "ios") && (
        <div className="rounded-3xl border border-emerald-500/25 bg-emerald-500/[0.04] p-5">
          <div className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-emerald-500" />
            <h3 className="text-sm font-bold text-zinc-950 dark:text-white">
              {isZh
                ? "iOS 独立开发变现与过审避坑清单"
                : "iOS Indie Monetization & App Review Playbook"}
            </h3>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {IOS_INDIE_PLAYBOOK.map((item) => (
              <div
                key={item.title.en}
                className="rounded-2xl border border-zinc-200/80 bg-white/80 p-3.5 dark:border-white/[0.08] dark:bg-black/40"
              >
                <div className="text-xs font-bold text-zinc-950 dark:text-white">
                  {isZh ? item.title.zh : item.title.en}
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {isZh ? item.detail.zh : item.detail.en}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
