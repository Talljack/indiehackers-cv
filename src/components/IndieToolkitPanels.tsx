"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Cpu,
  ExternalLink,
  Globe,
  Megaphone,
  Palette,
  ShieldAlert,
  Smartphone,
  Sparkles,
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
import { cn } from "@/lib/utils";

const ROADMAP_STORAGE_KEY = "ihcv_toolkit_roadmap_v1";

export function IndieRoadmapPanel({
  isZh,
  onSwitchTab,
}: {
  isZh: boolean;
  onSwitchTab: (
    tab: "roadmap" | "stack" | "directories" | "copy" | "poster"
  ) => void;
}) {
  const [checkedIds, setCheckedIds] = useState<string[]>([]);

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
          <div className="font-mono text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
            {doneCount} / {totalTasks}{" "}
            <span className="text-xs font-normal text-zinc-500">({pct}%)</span>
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
                    return (
                      <li
                        key={task.id}
                        className={cn(
                          "rounded-2xl border p-3 transition-colors",
                          checked
                            ? "border-emerald-500/30 bg-emerald-500/[0.05]"
                            : "border-zinc-200/80 bg-zinc-50/70 dark:border-white/[0.07] dark:bg-white/[0.02]"
                        )}
                      >
                        <div className="flex items-start gap-2.5">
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
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span
                                className={cn(
                                  "text-xs font-semibold",
                                  checked
                                    ? "text-emerald-700 line-through opacity-80 dark:text-emerald-300"
                                    : "text-zinc-900 dark:text-zinc-100"
                                )}
                              >
                                {isZh ? task.title.zh : task.title.en}
                              </span>
                              {task.actionHref && task.actionLabel && (
                                <Link
                                  href={task.actionHref}
                                  className="inline-flex shrink-0 items-center gap-0.5 font-mono text-[10px] font-bold text-emerald-600 hover:underline dark:text-emerald-400"
                                >
                                  <span>
                                    {isZh
                                      ? task.actionLabel.zh
                                      : task.actionLabel.en}
                                  </span>
                                  <ArrowUpRight className="h-3 w-3" />
                                </Link>
                              )}
                              {task.actionTab && task.actionLabel && (
                                <button
                                  type="button"
                                  onClick={() => onSwitchTab(task.actionTab!)}
                                  className="inline-flex shrink-0 items-center gap-0.5 font-mono text-[10px] font-bold text-emerald-600 hover:underline dark:text-emerald-400"
                                >
                                  <span>
                                    {isZh
                                      ? task.actionLabel.zh
                                      : task.actionLabel.en}
                                  </span>
                                  <ArrowUpRight className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                            <p className="mt-1 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                              {isZh ? task.tip.zh : task.tip.en}
                            </p>
                          </div>
                        </div>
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

  const categories: {
    key: "all" | ToolkitCategory;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { key: "all", label: isZh ? "全部推荐" : "All", icon: Wrench },
    { key: "channels", label: isZh ? "推广渠道详解" : "Growth Channels", icon: Megaphone },
    { key: "global", label: isZh ? "出海与收款" : "Global & Payments", icon: Globe },
    { key: "ios", label: isZh ? "iOS 独立开发" : "iOS Indie", icon: Smartphone },
    { key: "ai_cost", label: isZh ? "AI API 与控本" : "AI & Cost Control", icon: Cpu },
    { key: "ops_risk", label: isZh ? "监控与风控" : "Ops & Risk", icon: ShieldAlert },
    { key: "design", label: isZh ? "UI 与组件库" : "Design & UI", icon: Palette },
    { key: "skills", label: isZh ? "好用 Skills" : "Agent Skills", icon: Sparkles },
  ];

  const [channelRegion, setChannelRegion] = useState<"all" | "global" | "cn">("all");

  const filteredChannels = useMemo(
    () =>
      channelRegion === "all"
        ? CHANNEL_PLAYBOOK
        : CHANNEL_PLAYBOOK.filter((c) => c.region === channelRegion),
    [channelRegion]
  );

  const filteredItems = useMemo(
    () =>
      cat === "all"
        ? TOOLKIT_ITEMS
        : cat === "channels"
          ? []
          : TOOLKIT_ITEMS.filter((item) => item.category === cat),
    [cat]
  );

  return (
    <div className="mt-6 space-y-6">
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
        {filteredItems.map((item) => (
          <div
            key={item.id}
            className="flex flex-col justify-between rounded-3xl border border-zinc-200/90 bg-white p-5 transition-colors hover:border-emerald-500/40 dark:border-white/[0.08] dark:bg-[#0B0B0F]"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-zinc-950 dark:text-white">
                      {item.name}
                    </h3>
                    <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                      {isZh ? item.badge.zh : item.badge.en}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-zinc-500">
                    {isZh ? item.freeTier.zh : item.freeTier.en}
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
            </div>
            <div className="mt-3.5 rounded-xl border border-zinc-100 bg-zinc-50 px-3 py-2 text-[11px] text-zinc-600 dark:border-white/[0.06] dark:bg-white/[0.03] dark:text-zinc-400">
              <strong className="font-semibold text-zinc-900 dark:text-zinc-200">
                {isZh ? "实战建议：" : "Pro tip: "}
              </strong>
              {isZh ? item.whenToUse.zh : item.whenToUse.en}
            </div>
          </div>
        ))}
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
