"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Crown,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Image as ImageIcon,
  Layers,
  Loader2,
  Lock,
  Rocket,
  Search,
  Send,
  Sparkles,
  Wrench,
  Zap,
} from "lucide-react";
import {
  LAUNCH_DIRECTORIES,
  type DirectoryRegion,
} from "@/data/launch-directories";
import {
  IndieRoadmapPanel,
  IndieStackPanel,
} from "@/components/IndieToolkitPanels";
import { useI18n } from "@/lib/i18n/context";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type SubmissionStatus = "todo" | "submitted" | "live" | "skipped";
type LaunchTab = "roadmap" | "stack" | "directories" | "copy" | "poster";

interface LaunchCopyPack {
  productHuntTagline: string;
  productHuntComment: string;
  showHn: string;
  v2ex: string;
  reddit: string;
  xThread: string;
  jike: string;
}

const LOCAL_TRACKER_KEY = "ihcv_launch_tracker_v1";

export function LaunchKitClient({ isPro = false }: { isPro?: boolean }) {
  const { locale } = useI18n();
  const isZh = locale === "zh";
  const searchParams = useSearchParams();
  const unlocked = searchParams.get("unlocked");
  const booked = searchParams.get("booked");
  const tabParam = searchParams.get("tab") as LaunchTab | null;
  const validTabs: LaunchTab[] = ["roadmap", "stack", "directories", "copy", "poster"];

  const [tab, setTab] = useState<LaunchTab>(
    tabParam && validTabs.includes(tabParam) ? tabParam : "roadmap"
  );
  const [liveDirectories, setLiveDirectories] = useState(LAUNCH_DIRECTORIES);
  const [dirStats, setDirStats] = useState<
    Record<string, { approvedCount: number; brokenCount: number; avgDays: number | null }>
  >({});
  const [votedDirs, setVotedDirs] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch("/api/launch/directories")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.items) && d.items.length > 0) {
          setLiveDirectories(d.items);
        }
      })
      .catch(() => {});
    fetch("/api/launch/directory-stats")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.stats && typeof d.stats === "object") setDirStats(d.stats);
      })
      .catch(() => {});
  }, []);

  const reportDirOutcome = async (
    directoryId: string,
    outcome: "fast" | "medium" | "slow" | "broken"
  ) => {
    setVotedDirs((prev) => ({ ...prev, [directoryId]: outcome }));
    try {
      const res = await fetch("/api/launch/directory-stats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ directoryId, outcome }),
      });
      if (res.ok) {
        const d = await res.json();
        if (d?.stat) {
          setDirStats((prev) => ({ ...prev, [directoryId]: d.stat }));
        }
      }
    } catch {
      // non-blocking
    }
  };
  useEffect(() => {
    if (tabParam && validTabs.includes(tabParam)) {
      setTab(tabParam);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabParam]);
  const [userSignedIn, setUserSignedIn] = useState(false);

  // Shared product metadata across all 3 tabs
  const [productName, setProductName] = useState("My Product");
  const [productUrl, setProductUrl] = useState("https://yourproduct.com");
  const [tagline, setTagline] = useState(
    "One-sentence value prop explaining what problem your product solves."
  );
  const [targetAudience, setTargetAudience] = useState(
    "Indie hackers, solo founders, and small teams"
  );
  const [pricingText, setPricingText] = useState("Free tier + $19/mo Pro");
  const [story, setStory] = useState("");
  const [makerName, setMakerName] = useState("Maker");

  // Directory tracker state
  const [regionFilter, setRegionFilter] = useState<"all" | DirectoryRegion>(
    "all"
  );
  const [dofollowOnly, setDofollowOnly] = useState(false);
  const [freeOnly, setFreeOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [statusMap, setStatusMap] = useState<Record<string, SubmissionStatus>>(
    {}
  );

  // AI 6-platform copy generator state
  const [generatingCopy, setGeneratingCopy] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [copyPack, setCopyPack] = useState<LaunchCopyPack | null>(null);
  const [copyProvider, setCopyProvider] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [checkUrl, setCheckUrl] = useState("");
  const [checkingBacklink, setCheckingBacklink] = useState(false);
  const [backlinkResult, setBacklinkResult] = useState<{
    live: boolean;
    isDoFollow: boolean;
    statusCode: number;
    error?: string;
  } | null>(null);

  const handleCheckBacklink = async () => {
    if (!checkUrl.trim() || !productUrl.trim()) return;
    setCheckingBacklink(true);
    setBacklinkResult(null);
    try {
      const res = await fetch("/api/launch/check-backlink", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          directoryUrl: checkUrl.trim(),
          targetDomain: productUrl.trim(),
        }),
      });
      const data = await res.json();
      if (res.status === 401) {
        window.dispatchEvent(new CustomEvent("ihcv:open-auth"));
        setBacklinkResult({
          live: false,
          isDoFollow: false,
          statusCode: 401,
          error: isZh ? "请先登录再检测外链存活状态" : "Please sign in to check backlinks",
        });
        return;
      }
      if (!res.ok) {
        setBacklinkResult({
          live: false,
          isDoFollow: false,
          statusCode: res.status,
          error: data.error || (isZh ? "检测失败" : "Check failed"),
        });
        return;
      }
      setBacklinkResult({
        live: Boolean(data.live),
        isDoFollow: Boolean(data.isDoFollow),
        statusCode: Number(data.statusCode || 200),
      });
    } catch {
      setBacklinkResult({
        live: false,
        isDoFollow: false,
        statusCode: 0,
        error: isZh ? "网络异常" : "Network error",
      });
    } finally {
      setCheckingBacklink(false);
    }
  };

  // Multi-Platform Poster Studio state
  const [posterTheme, setPosterTheme] = useState<
    "obsidian" | "amber" | "cobalt" | "light" | "rose" | "terminal"
  >("obsidian");
  const [posterPreset, setPosterPreset] = useState<
    "ph" | "x" | "xhs" | "square"
  >("ph");
  const [posterLayout, setPosterLayout] = useState<
    "hero" | "milestone" | "cards"
  >("hero");
  const [posterBadge, setPosterBadge] = useState("LIVE ON PRODUCT HUNT");
  const [posterMetric, setPosterMetric] = useState("v1.0 Built Solo");
  const [posterBullets, setPosterBullets] = useState(
    "Zero Setup|60+ High-DR Directories|Free Tier Forever"
  );

  // Paid DFY / Launch Kit Checkout state
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null);
  const [checkoutNotice, setCheckoutNotice] = useState<string | null>(null);
  const [dfyEmail, setDfyEmail] = useState("");

  // Load tracker state from localStorage + Supabase if logged in
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LOCAL_TRACKER_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, SubmissionStatus>;
        setStatusMap(parsed);
      }
    } catch {
      // ignore
    }

    const supabase = createClient();
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setUserSignedIn(true);
        if (data.user.email) setDfyEmail(data.user.email);
        fetch(
          `/api/launch/submissions?product=${encodeURIComponent(productName)}`
        )
          .then((r) => (r.ok ? r.json() : null))
          .then((res) => {
            if (Array.isArray(res?.submissions) && res.submissions.length > 0) {
              setStatusMap((prev) => {
                const next = { ...prev };
                for (const row of res.submissions) {
                  next[row.directory_id] = row.status as SubmissionStatus;
                }
                return next;
              });
            }
          })
          .catch(() => {});
      }
    });
  }, [productName]);

  const updateDirStatus = (dirId: string, nextStatus: SubmissionStatus) => {
    setStatusMap((prev) => {
      const next = { ...prev, [dirId]: nextStatus };
      try {
        localStorage.setItem(LOCAL_TRACKER_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });

    if (userSignedIn) {
      fetch("/api/launch/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productName,
          directoryId: dirId,
          status: nextStatus,
        }),
      }).catch(() => {});
    }
  };

  const filteredDirs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return liveDirectories.filter((d) => {
      if (regionFilter !== "all" && d.region !== regionFilter) return false;
      if (dofollowOnly && d.linkType !== "DoFollow") return false;
      if (freeOnly && d.pricing === "Paid") return false;
      if (!q) return true;
      return `${d.name} ${d.tipEn} ${d.tipZh}`.toLowerCase().includes(q);
    }).sort((a, b) => b.dr - a.dr);
  }, [liveDirectories, regionFilter, dofollowOnly, freeOnly, search]);

  const stats = useMemo(() => {
    let submitted = 0;
    let live = 0;
    let dofollowCount = 0;
    for (const d of liveDirectories) {
      const st = statusMap[d.id] || "todo";
      if (st === "submitted") submitted++;
      if (st === "live") live++;
      if (d.linkType === "DoFollow") dofollowCount++;
    }
    const done = submitted + live;
    const pct = liveDirectories.length
      ? Math.round((done / liveDirectories.length) * 100)
      : 0;
    return { submitted, live, done, pct, dofollowCount };
  }, [liveDirectories, statusMap]);

  const handleExportCsv = () => {
    if (!isPro) {
      setCheckoutNotice(
        isZh
          ? "导出全部 60+ 导航站 CSV 为 Pro 权益，升级 Pro（$5/月 或 $39 终身）即可无限导出。"
          : "Exporting the full 60+ directory CSV is a Pro feature ($5/mo or $39 Lifetime)."
      );
      return;
    }
    const rows = [
      ["Name", "Region", "DR", "LinkType", "Pricing", "Status", "SubmitURL"],
      ...liveDirectories.map((d) => [
        d.name,
        d.region,
        String(d.dr),
        d.linkType,
        d.pricing,
        statusMap[d.id] || "todo",
        d.submitUrl,
      ]),
    ];
    const csv = rows
      .map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${productName.toLowerCase().replace(/\s+/g, "-")}-launch-directories.csv`;
    link.click();
  };

  const handleGenerateCopy = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneratingCopy(true);
    setCopyError(null);
    try {
      const res = await fetch("/api/launch/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productName,
          url: productUrl,
          tagline,
          targetAudience,
          pricing: pricingText,
          story,
          makerName,
        }),
      });
      const data = await res.json();
      if (res.status === 401) {
        window.dispatchEvent(new CustomEvent("ihcv:open-auth"));
        setCopyError(
          isZh
            ? "请先登录账号，即可免费生成 6 平台首发文案。"
            : "Please sign in first to generate 6-platform launch copy."
        );
        return;
      }
      if (!res.ok) {
        setCopyError(
          data.error ||
            (isZh ? "生成失败，请稍后再试。" : "Failed to generate copy. Please try again.")
        );
        return;
      }
      if (data.pack) {
        setCopyPack(data.pack);
        setCopyProvider(data.provider || "deepseek");
      }
    } catch {
      setCopyError(
        isZh ? "网络异常，请稍后再试。" : "Network error. Please try again."
      );
    } finally {
      setGeneratingCopy(false);
    }
  };

  const posterDims = useMemo(() => {
    const map = {
      ph: { label: "1270×760", aspect: "aspect-[1270/760]", maxW: "max-w-full" },
      x: { label: "1200×630", aspect: "aspect-[1200/630]", maxW: "max-w-full" },
      xhs: { label: "1080×1350", aspect: "aspect-[4/5]", maxW: "max-w-[440px]" },
      square: { label: "1080×1080", aspect: "aspect-square", maxW: "max-w-[500px]" },
    } as const;
    return map[posterPreset];
  }, [posterPreset]);

  const posterUrl = useMemo(() => {
    const params = new URLSearchParams({
      name: productName || "My Product",
      tagline: tagline || "Ship faster with verified proof-of-work.",
      url: productUrl || "indiehackers.cv",
      badge: posterBadge,
      metric: posterMetric,
      bullets: posterBullets,
      theme: posterTheme,
      preset: posterPreset,
      layout: posterLayout,
    });
    return `/api/og/launch?${params.toString()}`;
  }, [
    productName,
    tagline,
    productUrl,
    posterBadge,
    posterMetric,
    posterBullets,
    posterTheme,
    posterPreset,
    posterLayout,
  ]);

  const handleCheckout = async (sku: "launch_kit" | "dfy_submit") => {
    setCheckoutLoading(sku);
    setCheckoutNotice(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan: sku,
          email: dfyEmail || undefined,
          productName,
          productUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCheckoutNotice(data.error || "Checkout failed.");
      } else if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else {
        setCheckoutNotice(
          isZh
            ? `订单接口已就绪（${sku === "dfy_submit" ? "$39 代提交 50+ 导航站" : "$19 Launch Kit 完整包"}）！配置 CREEM_API_KEY 或 STRIPE_SECRET_KEY 后即可跳转真实收款页。`
            : data.message
        );
      }
    } catch {
      setCheckoutNotice(isZh ? "网络异常，请稍后重试。" : "Network error.");
    } finally {
      setCheckoutLoading(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      {(unlocked || booked) && (
        <div className="mb-6 flex items-center gap-2.5 rounded-2xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-xs font-semibold text-emerald-700 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          <span>
            {booked === "dfy_submit"
              ? isZh
                ? "已收到你的 50+ 导航站代提交订单！我们将在 72 小时内完成提交并把收录与外链报告发至你的邮箱。"
                : "Your Done-For-You 50+ directory submission order is confirmed! Expect your backlink report within 72h."
              : isZh
                ? "Launch Kit Pro 已解锁！所有 AI 首发文案与高清发布素材均可无限生成。"
                : "Launch Kit Pro unlocked! Enjoy unlimited 6-platform AI launch copy & gallery assets."}
          </span>
        </div>
      )}

      {/* Hero */}
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
            <Rocket className="h-3.5 w-3.5" />
            <span>
              {isZh
                ? "独立开发者一站式工具箱 · Lv.1 新手 → Lv.6 老手"
                : "All-in-One Indie Hacker Toolkit · Lv.1 → Lv.6"}
            </span>
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-zinc-950 sm:text-4xl dark:text-white">
            {isZh
              ? "从 0 到 1 独立开发工具箱：出海、iOS、AI 控本、Skills 与 60+ 发布渠道"
              : "The Indie Hacker Toolkit: Roadmap, Stack, AI Cost Control, Skills & Launch"}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            {isZh
              ? "覆盖 6 阶段通关路线、出海收款横评、iOS 独立开发避坑、AI API 成本控制、UI 组件与好用 Agent Skills，以及 60+ 高权重导航站与 AI 6 平台首发文案。"
              : "6-stage interactive roadmap, global payment rails, iOS indie playbook, AI API cost control, UI libraries & Agent Skills, plus 60+ launch directories and 6-platform AI copy."}
          </p>
        </div>

        {/* Context-aware top-right action */}
        {tab === "directories" ? (
          <div className="flex shrink-0 items-center gap-4 rounded-2xl border border-zinc-200 bg-white px-4 py-3 dark:border-white/10 dark:bg-[#0B0B0F]">
            <div>
              <div className="font-mono text-[10px] uppercase text-zinc-500">
                {isZh ? "导航站打卡进度" : "DIRECTORY PROGRESS"}
              </div>
              <div className="mt-0.5 font-mono text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                {stats.done} / {liveDirectories.length}{" "}
                <span className="text-xs font-normal text-zinc-500">
                  ({stats.pct}%)
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              aria-label="Export CSV"
              title={isZh ? "导出提交进度 CSV" : "Export CSV"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-emerald-500/40 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200"
            >
              <FileSpreadsheet className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("ihcv:open-agent"))}
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-4 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-500/15 dark:text-emerald-300"
          >
            <Sparkles className="h-4 w-4 text-emerald-500" />
            <span>{isZh ? "问独立开发 Agent (⌘K)" : "Ask Indie Agent (⌘K)"}</span>
          </button>
        )}
      </div>

      {/* Mode Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-zinc-200 pb-3 dark:border-white/[0.08]">
        {(
          [
            [
              "roadmap",
              Compass,
              isZh ? "出海路线图" : "Roadmap",
            ],
            [
              "stack",
              Wrench,
              isZh ? "效率工具栈" : "Toolkit & Skills",
            ],
            [
              "directories",
              Layers,
              isZh
                ? `分发导航库 (${stats.done}/${liveDirectories.length})`
                : `Launch Directory (${stats.done}/${liveDirectories.length})`,
            ],
            [
              "copy",
              Sparkles,
              isZh ? "首发文案" : "Launch Copy",
            ],
            [
              "poster",
              ImageIcon,
              isZh ? "海报工坊" : "Poster Studio",
            ],
          ] as const
        ).map(([key, Icon, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-colors",
              tab === key
                ? "bg-zinc-950 text-white dark:bg-emerald-400 dark:text-zinc-950"
                : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB 0: 6-Stage Beginner -> Veteran Roadmap */}
      {tab === "roadmap" && (
        <IndieRoadmapPanel
          isZh={isZh}
          productName={productName}
          onSwitchTab={setTab}
        />
      )}

      {/* TAB 0.5: Curated Stack, Payments, iOS, AI Cost Control, UI & Skills */}
      {tab === "stack" && <IndieStackPanel isZh={isZh} />}

      {/* DFY Banner: strictly scoped to 60+ Directories tab */}
      {tab === "directories" && (
        <div className="mt-6 rounded-3xl border border-amber-500/30 bg-gradient-to-r from-amber-500/[0.08] via-emerald-500/[0.06] to-cyan-500/[0.06] p-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-amber-400 px-2 py-0.5 font-mono text-[10px] font-black uppercase text-zinc-950">
                  SAVE 12 HOURS
                </span>
                <h2 className="text-sm font-bold text-zinc-950 dark:text-white">
                  {isZh
                    ? "不想手动一个个填表？我们 72 小时内帮你代提交 50+ 高权重导航站 + 交付反链清单"
                    : "Hate filling out 50 forms? We submit your product to 50+ high-DR directories in 72h"}
                </h2>
              </div>
              <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                {isZh
                  ? "覆盖海外高 DR DoFollow 目录 + AI 工具库 + 中文独立开发者渠道，交付带收录状态与截图的完整外链报告。"
                  : "Covers top DoFollow SaaS & AI directories + indie launchpads, delivered with a full verified backlink spreadsheet."}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="email"
                value={dfyEmail}
                onChange={(e) => setDfyEmail(e.target.value)}
                placeholder={isZh ? "接收报告邮箱" : "Report email"}
                className="h-9 w-48 rounded-xl border border-zinc-300 bg-white px-3 font-mono text-xs text-zinc-900 focus:outline-none dark:border-white/15 dark:bg-black/50 dark:text-white"
              />
              <button
                type="button"
                onClick={() => handleCheckout("dfy_submit")}
                disabled={checkoutLoading !== null}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-amber-400 px-4 text-xs font-bold text-zinc-950 shadow-[0_0_20px_rgba(245,158,11,0.28)] hover:bg-amber-300 disabled:opacity-50"
              >
                {checkoutLoading === "dfy_submit" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Zap className="h-3.5 w-3.5" />
                )}
                <span>
                  {isZh ? "50+ 目录代提交 · $39" : "Done-For-You 50+ · $39"}
                </span>
              </button>
            </div>
          </div>
          {checkoutNotice && (
            <p className="mt-3 rounded-xl border border-emerald-500/30 bg-black/10 px-3 py-2 text-xs text-emerald-900 dark:bg-black/40 dark:text-emerald-200">
              {checkoutNotice}
            </p>
          )}
        </div>
      )}

      {/* Shared Product Quick Bar (shown on launch execution tabs) */}
      {(tab === "directories" || tab === "copy" || tab === "poster") && (
        <div className="mt-4 grid gap-3 rounded-2xl border border-zinc-200 bg-white p-4 sm:grid-cols-3 dark:border-white/[0.08] dark:bg-[#0B0B0F]">
            <div>
              <label className="block font-mono text-[10px] font-semibold uppercase text-zinc-500">
                {isZh ? "当前发布产品" : "Active Product"}
              </label>
              <input
                type="text"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                className="mt-1 h-9 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-xs font-bold text-zinc-950 focus:border-emerald-500/50 focus:outline-none dark:border-white/10 dark:bg-black/50 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] font-semibold uppercase text-zinc-500">
                {isZh ? "官网地址" : "Product URL"}
              </label>
              <input
                type="url"
                value={productUrl}
                onChange={(e) => setProductUrl(e.target.value)}
                className="mt-1 h-9 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 font-mono text-xs text-zinc-900 focus:border-emerald-500/50 focus:outline-none dark:border-white/10 dark:bg-black/50 dark:text-zinc-200"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] font-semibold uppercase text-zinc-500">
                {isZh ? "一句话定位" : "One-Line Tagline"}
              </label>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="mt-1 h-9 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-xs text-zinc-900 focus:border-emerald-500/50 focus:outline-none dark:border-white/10 dark:bg-black/50 dark:text-zinc-200"
              />
            </div>
          </div>
      )}

      {/* TAB 1: 60+ High-DR Launch Directories */}
      {tab === "directories" && (
        <div className="mt-6">
          {/* Quick-Fill Copy Capsule + Backlink Liveness Checker */}
          <div className="mb-5 grid gap-3 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.04] p-4 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                {isZh
                  ? "⚡ 导航站一键填表胶囊（点一下秒复制，逐站粘贴省 2 小时）"
                  : "⚡ Quick-Fill Capsule (1-Click Copy Fields for Any Directory Form)"}
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {(
                  [
                    ["cap_name", isZh ? "产品名" : "Name", productName],
                    ["cap_url", isZh ? "官网 URL" : "URL", productUrl],
                    [
                      "cap_short",
                      isZh ? "40字短标语" : "Short Tagline (40c)",
                      tagline.slice(0, 60),
                    ],
                    [
                      "cap_med",
                      isZh ? "140字简介" : "Pitch (140c)",
                      `${productName} — ${tagline}. Built for ${targetAudience}. Pricing: ${pricingText}.`,
                    ],
                    [
                      "cap_long",
                      isZh ? "500字详述" : "Full Description",
                      `${productName} (${productUrl})\n\n${tagline}\n\nWho it's for: ${targetAudience}\nPricing: ${pricingText}\nStory: ${story}`,
                    ],
                  ] as const
                ).map(([key, label, value]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(value);
                      setCopiedKey(key);
                      setTimeout(() => setCopiedKey(null), 1500);
                    }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 font-mono text-[11px] font-semibold text-zinc-800 hover:border-emerald-500/50 dark:border-white/10 dark:bg-black/40 dark:text-zinc-200"
                  >
                    {copiedKey === key ? (
                      <Check className="h-3 w-3 text-emerald-500" />
                    ) : (
                      <Copy className="h-3 w-3 text-zinc-400" />
                    )}
                    <span>{copiedKey === key ? (isZh ? "已复制" : "Copied") : label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-emerald-500/15 pt-3 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-4 lg:pt-0">
              <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {isZh
                  ? "🔍 DoFollow 外链存活自动巡检"
                  : "🔍 Live DoFollow Backlink Checker"}
              </div>
              <div className="mt-2 flex gap-2">
                <input
                  type="url"
                  value={checkUrl}
                  onChange={(e) => setCheckUrl(e.target.value)}
                  placeholder={
                    isZh
                      ? "粘贴已提交的目录收录页网址..."
                      : "Paste directory listing URL..."
                  }
                  className="h-8 min-w-0 flex-1 rounded-lg border border-zinc-200 bg-white px-2.5 font-mono text-[11px] text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500/50 focus:outline-none dark:border-white/10 dark:bg-black/50 dark:text-zinc-100"
                />
                <button
                  type="button"
                  onClick={handleCheckBacklink}
                  disabled={checkingBacklink || !checkUrl.trim()}
                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-emerald-500 px-3 font-mono text-[11px] font-bold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50"
                >
                  {checkingBacklink ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : null}
                  <span>{isZh ? "检测" : "Check"}</span>
                </button>
              </div>
              {backlinkResult && (
                <p className="mt-1.5 font-mono text-[11px]">
                  {backlinkResult.error ? (
                    <span className="text-amber-600 dark:text-amber-300">
                      {backlinkResult.error}
                    </span>
                  ) : backlinkResult.live ? (
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      {backlinkResult.isDoFollow
                        ? isZh
                          ? "✓ 已收录且为 DoFollow 权重外链！"
                          : "✓ Live & DoFollow backlink confirmed!"
                        : isZh
                          ? "✓ 已收录（当前为 NoFollow 链接）"
                          : "✓ Live backlink found (rel=nofollow)"}
                    </span>
                  ) : (
                    <span className="text-zinc-500">
                      {isZh
                        ? `暂未检测到指向你域名的外链（HTTP ${backlinkResult.statusCode}）`
                        : `Target domain link not found yet (HTTP ${backlinkResult.statusCode})`}
                    </span>
                  )}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ["all", isZh ? "全部" : "All"],
                  ["global", isZh ? "海外 SaaS / 榜单" : "Global Launchpads"],
                  ["ai", isZh ? "AI 导航站" : "AI Directories"],
                  ["zh", isZh ? "中文渠道" : "Chinese Channels"],
                  ["community", isZh ? "高流量社区" : "Communities"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setRegionFilter(key)}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                    regionFilter === key
                      ? "bg-zinc-950 text-white dark:bg-emerald-400 dark:text-zinc-950"
                      : "border border-zinc-200 bg-white text-zinc-600 hover:text-zinc-950 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-400 dark:hover:text-white"
                  )}
                >
                  {label}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setDofollowOnly((v) => !v)}
                className={cn(
                  "rounded-full border px-3 py-1 font-mono text-[11px] font-bold transition-colors",
                  dofollowOnly
                    ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "border-zinc-200 bg-white text-zinc-500 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-400"
                )}
              >
                DoFollow ({stats.dofollowCount})
              </button>

              <button
                type="button"
                onClick={() => setFreeOnly((v) => !v)}
                className={cn(
                  "rounded-full border px-3 py-1 font-mono text-[11px] font-bold transition-colors",
                  freeOnly
                    ? "border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300"
                    : "border-zinc-200 bg-white text-zinc-500 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-400"
                )}
              >
                {isZh ? "仅免费/Freemium" : "Free Only"}
              </button>
            </div>

            <div className="relative w-full sm:w-60">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isZh ? "搜索渠道名或关键词..." : "Filter directories..."}
                className="h-9 w-full rounded-xl border border-zinc-200 bg-white pl-8 pr-3 text-xs text-zinc-900 focus:border-emerald-500/50 focus:outline-none dark:border-white/10 dark:bg-[#0B0B0F] dark:text-white"
              />
            </div>
          </div>

          <div className="mt-4 overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-xs dark:border-white/[0.08] dark:bg-[#0B0B0F]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-zinc-100 bg-zinc-50/80 font-mono text-[10px] uppercase tracking-wider text-zinc-500 dark:border-white/[0.06] dark:bg-white/[0.02]">
                  <tr>
                    <th className="px-4 py-3">{isZh ? "渠道名称" : "Directory"}</th>
                    <th className="px-3 py-3 text-center">DR</th>
                    <th className="hidden px-3 py-3 sm:table-cell">
                      {isZh ? "外链属性" : "Link"}
                    </th>
                    <th className="hidden px-3 py-3 md:table-cell">
                      {isZh ? "实战上榜技巧" : "Insider Tip"}
                    </th>
                    <th className="px-3 py-3">{isZh ? "提交进度" : "Status"}</th>
                    <th className="px-4 py-3 text-right">{isZh ? "直达" : "Go"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-white/[0.05]">
                  {(isPro ? filteredDirs : filteredDirs.slice(0, 20)).map((dir) => {
                    const currentStatus = statusMap[dir.id] || "todo";
                    return (
                      <tr
                        key={dir.id}
                        className="transition-colors hover:bg-zinc-50/80 dark:hover:bg-white/[0.02]"
                      >
                        <td className="px-4 py-3">
                          <div className="font-bold text-zinc-950 dark:text-white">
                            {dir.name}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-zinc-500">
                            <span>{dir.pricing}</span>
                            <span>·</span>
                            <span className="uppercase">{dir.region}</span>
                            {dirStats[dir.id]?.avgDays != null && (
                              <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-600 dark:text-emerald-300">
                                {isZh
                                  ? `实测 ~${dirStats[dir.id].avgDays}d 过审 (${dirStats[dir.id].approvedCount})`
                                  : `~${dirStats[dir.id].avgDays}d avg (${dirStats[dir.id].approvedCount})`}
                              </span>
                            )}
                            {(dirStats[dir.id]?.brokenCount || 0) >= 2 && (
                              <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-semibold text-amber-600 dark:text-amber-300">
                                {isZh ? "⚠ 掉链反馈" : "⚠ Link reports"}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span
                            className={cn(
                              "inline-block rounded-md px-2 py-0.5 font-mono text-[11px] font-bold",
                              dir.dr >= 80
                                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                                : dir.dr >= 65
                                  ? "bg-cyan-500/15 text-cyan-600 dark:text-cyan-300"
                                  : "bg-zinc-100 text-zinc-600 dark:bg-white/[0.06] dark:text-zinc-300"
                            )}
                          >
                            {dir.dr}
                          </span>
                        </td>
                        <td className="hidden px-3 py-3 sm:table-cell">
                          <span
                            className={cn(
                              "rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold",
                              dir.linkType === "DoFollow"
                                ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                : "border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-400"
                            )}
                          >
                            {dir.linkType}
                          </span>
                        </td>
                        <td className="hidden max-w-sm px-3 py-3 text-[11px] leading-relaxed text-zinc-600 md:table-cell dark:text-zinc-400">
                          {isZh ? dir.tipZh : dir.tipEn}
                        </td>
                        <td className="px-3 py-3">
                          <select
                            value={currentStatus}
                            onChange={(e) =>
                              updateDirStatus(
                                dir.id,
                                e.target.value as SubmissionStatus
                              )
                            }
                            aria-label={`Status for ${dir.name}`}
                            className={cn(
                              "h-7 rounded-lg border px-2 font-mono text-[11px] font-semibold focus:outline-none",
                              currentStatus === "live"
                                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                : currentStatus === "submitted"
                                  ? "border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                  : "border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-white/10 dark:bg-black/40 dark:text-zinc-400"
                            )}
                          >
                            <option value="todo">
                              {isZh ? "待提交" : "To Do"}
                            </option>
                            <option value="submitted">
                              {isZh ? "已提交" : "Submitted"}
                            </option>
                            <option value="live">
                              {isZh ? "已收录 ✓" : "Live ✓"}
                            </option>
                            <option value="skipped">
                              {isZh ? "跳过" : "Skip"}
                            </option>
                          </select>
                          {(currentStatus === "submitted" || currentStatus === "live") && (
                            <div className="mt-1 flex flex-wrap gap-1">
                              {(
                                [
                                  { id: "fast", label: "⚡1-3d" },
                                  { id: "medium", label: "⏱4-7d" },
                                  { id: "broken", label: isZh ? "⚠掉链" : "⚠Dead" },
                                ] as const
                              ).map((opt) => (
                                <button
                                  key={opt.id}
                                  type="button"
                                  disabled={Boolean(votedDirs[dir.id])}
                                  onClick={() => void reportDirOutcome(dir.id, opt.id)}
                                  className={cn(
                                    "rounded border px-1.5 py-0.5 font-mono text-[9px] transition-colors",
                                    votedDirs[dir.id] === opt.id
                                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                                      : "border-zinc-200 text-zinc-500 hover:border-zinc-400 hover:text-zinc-900 dark:border-white/10 dark:text-zinc-400 dark:hover:text-white"
                                  )}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <a
                            href={dir.submitUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Submit to ${dir.name}`}
                            title={isZh ? `前往 ${dir.name} 提交` : `Open ${dir.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700 transition-colors hover:border-emerald-500/50 hover:text-emerald-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {!isPro && filteredDirs.length > 20 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-amber-500/25 bg-amber-500/[0.06] px-5 py-4">
                <div className="flex items-center gap-2 text-xs text-amber-800 dark:text-amber-200">
                  <Lock className="h-4 w-4 shrink-0 text-amber-500" />
                  <span>
                    {isZh
                      ? `免费版展示前 20 个高权重导航站（还有 ${filteredDirs.length - 20} 个隐藏）· 升级 Pro 解锁全部 60+ 名单、CSV 导出与无限外链巡检`
                      : `Free shows top 20 directories (${filteredDirs.length - 20} more available) · Upgrade to Pro for all 60+, CSV export & unlimited backlink checks`}
                  </span>
                </div>
                <Link
                  href="/pricing"
                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl bg-amber-400 px-3.5 font-mono text-[11px] font-bold text-zinc-950 hover:bg-amber-300"
                >
                  <Crown className="h-3.5 w-3.5" />
                  <span>{isZh ? "解锁全部 60+ · $5/月起" : "Unlock All 60+ · $5/mo"}</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: AI 6-Platform Launch Copy Generator */}
      {tab === "copy" && (
        <div className="mt-6 space-y-5">
          <form
            onSubmit={handleGenerateCopy}
            className="grid gap-4 rounded-3xl border border-zinc-200 bg-white p-6 sm:grid-cols-2 dark:border-white/[0.08] dark:bg-[#0B0B0F]"
          >
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                {isZh ? "目标用户群体" : "Target Audience"}
              </label>
              <input
                type="text"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-xs text-zinc-900 dark:border-white/10 dark:bg-black/50 dark:text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                  {isZh ? "定价模式" : "Pricing"}
                </label>
                <input
                  type="text"
                  value={pricingText}
                  onChange={(e) => setPricingText(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-xs text-zinc-900 dark:border-white/10 dark:bg-black/50 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                  {isZh ? "创始人称呼" : "Maker Name"}
                </label>
                <input
                  type="text"
                  value={makerName}
                  onChange={(e) => setMakerName(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-xs text-zinc-900 dark:border-white/10 dark:bg-black/50 dark:text-white"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                {isZh
                  ? "为什么做这个产品 / 核心亮点（越具体，DeepSeek 生成的文案越像真人）"
                  : "Founder Story / Why You Built It (Specific details make copy 10x better)"}
              </label>
              <textarea
                rows={3}
                value={story}
                onChange={(e) => setStory(e.target.value)}
                placeholder={
                  isZh
                    ? "例如：我每次发新产品都要花一整天整理 50 个导航站和写不同平台的文案，于是用 Next.js + DeepSeek 做了一键发布神器..."
                    : "e.g., Every launch took me 2 days of copy-pasting forms across directories, so I automated the whole workflow..."
                }
                className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs text-zinc-900 focus:border-emerald-500/50 focus:outline-none dark:border-white/10 dark:bg-black/50 dark:text-white"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
              <span className="font-mono text-[11px] text-zinc-500">
                {copyProvider
                  ? `Generated via ${copyProvider.toUpperCase()}`
                  : isZh
                    ? "一键生成：Product Hunt · Show HN · V2EX · Reddit · X Thread · 即刻"
                    : "Generates: Product Hunt · Show HN · V2EX · Reddit · X Thread · Jike"}
              </span>
              <button
                type="submit"
                disabled={generatingCopy}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-400 px-5 text-xs font-bold text-zinc-950 shadow-[0_0_20px_rgba(52,211,153,0.3)] hover:bg-emerald-300 disabled:opacity-50"
              >
                {generatingCopy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                <span>
                  {isZh ? "DeepSeek 一键生成 6 平台首发文案" : "Generate 6-Platform Launch Copy"}
                </span>
              </button>
            </div>
            {copyError && (
              <p className="mt-2.5 text-xs font-medium text-amber-700 dark:text-amber-300">
                {copyError}
              </p>
            )}
          </form>

          {copyPack && (
            <div className="grid gap-4 md:grid-cols-2">
              {(
                [
                  [
                    "ph",
                    "Product Hunt (Tagline + Maker First Comment)",
                    `Tagline (<=60 chars):\n${copyPack.productHuntTagline}\n\nMaker First Comment:\n${copyPack.productHuntComment}`,
                  ],
                  ["hn", "Hacker News (Show HN)", copyPack.showHn],
                  ["v2ex", "V2EX · 分享创造", copyPack.v2ex],
                  ["x", "X / Twitter Launch Thread", copyPack.xThread],
                  ["reddit", "Reddit r/SideProject", copyPack.reddit],
                  ["jike", "即刻 / 小红书 独立开发", copyPack.jike],
                ] as const
              ).map(([id, title, body]) => (
                <div
                  key={id}
                  className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5 dark:border-white/[0.08] dark:bg-[#0B0B0F]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        {title}
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(body);
                          setCopiedKey(id);
                          setTimeout(() => setCopiedKey(null), 1600);
                        }}
                        aria-label={`Copy ${title}`}
                        title={copiedKey === id ? "Copied" : "Copy"}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-600 hover:border-emerald-500/40 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300"
                      >
                        {copiedKey === id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                    <pre className="mt-3 whitespace-pre-wrap font-sans text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                      {body}
                    </pre>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Multi-Platform Poster Studio */}
      {tab === "poster" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 rounded-3xl border border-zinc-200 bg-white p-6 lg:col-span-5 dark:border-white/[0.08] dark:bg-[#0B0B0F]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-zinc-950 dark:text-white">
                {isZh
                  ? "多平台宣传图工坊（实时生成 PNG）"
                  : "Multi-Platform Poster Studio (PNG)"}
              </h2>
              <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                {posterDims.label}
              </span>
            </div>

            {/* 1-Click Scenario Presets */}
            <div>
              <label className="block text-xs font-semibold text-zinc-500">
                {isZh ? "一键场景套用" : "Quick Presets"}
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                {[
                  {
                    id: "ph-launch",
                    label: isZh ? "PH 首发主图" : "PH Launch Hero",
                    preset: "ph" as const,
                    layout: "hero" as const,
                    theme: "obsidian" as const,
                    badge: "LIVE ON PRODUCT HUNT",
                    metric: "v1.0 Built Solo",
                    bullets: "Zero Setup|Built Solo|Free Tier Forever",
                  },
                  {
                    id: "x-mrr",
                    label: isZh ? "X 收入 / 里程碑战报" : "X MRR Milestone",
                    preset: "x" as const,
                    layout: "milestone" as const,
                    theme: "amber" as const,
                    badge: "BUILD IN PUBLIC",
                    metric: "$1,000 MRR",
                    bullets: "30 Days Live|0 Ad Spend|Organic SEO",
                  },
                  {
                    id: "xhs-cards",
                    label: isZh ? "小红书 / 即刻 竖版" : "XHS / Jike 4:5",
                    preset: "xhs" as const,
                    layout: "cards" as const,
                    theme: "rose" as const,
                    badge: "INDIE MAKER LOG",
                    metric: "Solo Dev Shipped",
                    bullets: "Real Pain Point Solved|5-Min Setup|Free to Try",
                  },
                  {
                    id: "sq-release",
                    label: isZh ? "1:1 版本发布 / App 卡片" : "1:1 App Release",
                    preset: "square" as const,
                    layout: "cards" as const,
                    theme: "cobalt" as const,
                    badge: "NEW RELEASE v2.0",
                    metric: "iOS + Web",
                    bullets: "Native Speed|Offline First|One-Time Pro",
                  },
                ].map((scene) => (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => {
                      setPosterPreset(scene.preset);
                      setPosterLayout(scene.layout);
                      setPosterTheme(scene.theme);
                      setPosterBadge(scene.badge);
                      setPosterMetric(scene.metric);
                      setPosterBullets(scene.bullets);
                    }}
                    className="rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-left text-[11px] font-semibold text-zinc-700 transition-colors hover:border-emerald-500/40 hover:text-zinc-950 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:text-white"
                  >
                    {scene.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Platform Size Presets */}
            <div>
              <label className="block text-xs font-semibold text-zinc-500">
                {isZh ? "平台尺寸" : "Platform Size"}
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {(
                  [
                    ["ph", "PH 1270×760"],
                    ["x", "X 1200×630"],
                    ["xhs", isZh ? "小红书 4:5" : "Portrait 4:5"],
                    ["square", isZh ? "方形 1:1" : "Square 1:1"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPosterPreset(key)}
                    className={cn(
                      "rounded-xl border px-2 py-1.5 font-mono text-[10px] font-semibold transition-colors",
                      posterPreset === key
                        ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "border-zinc-200 text-zinc-500 hover:text-zinc-900 dark:border-white/10 dark:hover:text-zinc-200"
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Layout Templates */}
            <div>
              <label className="block text-xs font-semibold text-zinc-500">
                {isZh ? "排版模板" : "Layout Template"}
              </label>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                {(
                  [
                    ["hero", isZh ? "首发主图" : "Hero Pitch"],
                    ["milestone", isZh ? "数据战报" : "Milestone"],
                    ["cards", isZh ? "3 卖点卡片" : "3-Card Grid"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPosterLayout(key)}
                    className={cn(
                      "rounded-xl border px-2 py-1.5 text-[11px] font-semibold transition-colors",
                      posterLayout === key
                        ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "border-zinc-200 text-zinc-500 hover:text-zinc-900 dark:border-white/10 dark:hover:text-zinc-200"
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* 6 Color Themes */}
            <div>
              <label className="block text-xs font-semibold text-zinc-500">
                {isZh ? "配色主题" : "Theme"}
              </label>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                {(
                  ["obsidian", "amber", "cobalt", "light", "rose", "terminal"] as const
                ).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setPosterTheme(t)}
                    className={cn(
                      "rounded-xl border px-2 py-1.5 font-mono text-[11px] font-semibold capitalize transition-colors",
                      posterTheme === t
                        ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "border-zinc-200 text-zinc-500 dark:border-white/10"
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-500">
                  {isZh ? "顶部角标" : "Top Badge"}
                </label>
                <input
                  type="text"
                  value={posterBadge}
                  onChange={(e) => setPosterBadge(e.target.value)}
                  className="mt-1 h-9 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 font-mono text-xs text-zinc-900 dark:border-white/10 dark:bg-black/50 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-500">
                  {posterLayout === "milestone"
                    ? isZh
                      ? "核心大数字（如 $1,000 MRR）"
                      : "Hero Metric"
                    : isZh
                      ? "右上角指标"
                      : "Metric Pill"}
                </label>
                <input
                  type="text"
                  value={posterMetric}
                  onChange={(e) => setPosterMetric(e.target.value)}
                  className="mt-1 h-9 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 font-mono text-xs text-zinc-900 dark:border-white/10 dark:bg-black/50 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-500">
                {isZh ? "3 个卖点标签（用 | 分隔）" : "3 Feature Pills (| separated)"}
              </label>
              <input
                type="text"
                value={posterBullets}
                onChange={(e) => setPosterBullets(e.target.value)}
                className="mt-1 h-9 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-xs text-zinc-900 dark:border-white/10 dark:bg-black/50 dark:text-white"
              />
            </div>

            <a
              href={posterUrl}
              download={`${productName.toLowerCase().replace(/\s+/g, "-")}-${posterPreset}-${posterLayout}.png`}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 text-xs font-bold text-zinc-950 hover:bg-emerald-300"
            >
              <Download className="h-4 w-4" />
              <span>
                {isZh
                  ? `下载 ${posterDims.label} 高清 PNG`
                  : `Download ${posterDims.label} PNG`}
              </span>
            </a>
          </div>

          <div className="flex items-center justify-center rounded-3xl border border-zinc-200 bg-zinc-100/80 p-4 lg:col-span-7 dark:border-white/10 dark:bg-[#07070A]">
            <div
              className={cn(
                "w-full overflow-hidden rounded-2xl border border-zinc-200 bg-black shadow-2xl dark:border-white/10",
                posterDims.maxW
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={posterUrl}
                alt={`${productName} ${posterPreset} Launch Poster`}
                className={cn("w-full object-cover", posterDims.aspect)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
