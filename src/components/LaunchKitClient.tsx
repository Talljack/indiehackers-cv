"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Crown,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Flame,
  Image as ImageIcon,
  Layers,
  Loader2,
  Lock,
  Rocket,
  Search,
  Send,
  Sparkles,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import type { LandingPageRoastReport } from "@/app/api/launch/roast/route";
import {
  LAUNCH_DIRECTORIES,
  type DirectoryRegion,
} from "@/data/launch-directories";
import {
  IndieRoadmapPanel,
  IndieStackPanel,
  type StackViewKey,
} from "@/components/IndieToolkitPanels";
import { useI18n } from "@/lib/i18n/context";
import { createClient } from "@/lib/supabase/client";
import { trackFunnelEvent } from "@/lib/track-event";
import { cn } from "@/lib/utils";

type SubmissionStatus = "todo" | "submitted" | "live" | "skipped";
type LaunchTab = "roadmap" | "stack" | "directories" | "copy" | "roast";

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

export function LaunchKitClient({
  isPro = false,
  initialTab = null,
  initialUrl = null,
}: {
  isPro?: boolean;
  initialTab?: string | null;
  initialUrl?: string | null;
}) {
  const { locale } = useI18n();
  const isZh = locale === "zh";
  const tabParam = initialTab as LaunchTab | null;
  const validTabs: LaunchTab[] = ["roadmap", "stack", "directories", "copy", "roast"];

  const [tab, setTab] = useState<LaunchTab>(
    tabParam && validTabs.includes(tabParam) ? tabParam : "roadmap"
  );
  const [stackInitialView, setStackInitialView] =
    useState<StackViewKey>("starter");

  const handleSwitchTab = (nextTab: LaunchTab, stackView?: StackViewKey) => {
    if (stackView) setStackInitialView(stackView);
    setTab(nextTab);
  };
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

  // Shared product metadata across all tabs (clean placeholders instead of pre-filled dummy English text)
  const [productName, setProductName] = useState("");
  const [productUrl, setProductUrl] = useState("");
  const [tagline, setTagline] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [pricingText, setPricingText] = useState("");
  const [story, setStory] = useState("");
  const [makerName, setMakerName] = useState("");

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

  // 1-click URL Auto-Fill state
  const [importingUrl, setImportingUrl] = useState(false);
  const [importNotice, setImportNotice] = useState<string | null>(null);

  // Landing Page 5-Second Audit state
  const [roastUrl, setRoastUrl] = useState(initialUrl || "");
  const [roasting, setRoasting] = useState(false);
  const [roastError, setRoastError] = useState<string | null>(null);
  const [roastReport, setRoastReport] = useState<LandingPageRoastReport | null>(
    null
  );
  const autoRanInitialRoast = React.useRef(false);
  const modeTabsRef = React.useRef<HTMLDivElement | null>(null);

  // Keep active mode tab centered inside horizontal mobile tab strip
  useEffect(() => {
    const container = modeTabsRef.current;
    if (!container) return;
    const activeBtn = container.querySelector<HTMLButtonElement>(
      `button[data-tab="${tab}"]`
    );
    if (!activeBtn) return;
    const targetLeft =
      activeBtn.offsetLeft -
      container.clientWidth / 2 +
      activeBtn.offsetWidth / 2;
    container.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
  }, [tab]);

  const handleAutoFillFromUrl = async () => {
    const target = productUrl.trim();
    if (!target) return;
    setImportingUrl(true);
    setImportNotice(null);
    try {
      const res = await fetch("/api/import/product", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: target }),
      });
      if (res.status === 401) {
        window.dispatchEvent(new CustomEvent("ihcv:open-auth"));
        setImportNotice(
          isZh
            ? "请先登录后一键抓取落地页自动填充"
            : "Sign in to auto-fill product info from your URL"
        );
        return;
      }
      const data = await res.json();
      if (!res.ok || !data.product) {
        setImportNotice(
          data.error ||
            (isZh ? "未能抓取该链接，请检查网址是否可访问" : "Failed to fetch metadata from that URL")
        );
        return;
      }
      const p = data.product;
      if (p.name) setProductName(p.name);
      if (p.url) setProductUrl(p.url);
      const nextTagline = isZh
        ? p.tagline?.zh || p.tagline?.en
        : p.tagline?.en || p.tagline?.zh;
      if (nextTagline) setTagline(nextTagline);
      if (!story.trim() && Array.isArray(p.techStack) && p.techStack.length > 0) {
        setStory(
          isZh
            ? `基于 ${p.techStack.join(" / ")} 独立打造，核心解决：${nextTagline || p.name}`
            : `Built solo with ${p.techStack.join(" / ")} to solve: ${nextTagline || p.name}`
        );
      }
      setImportNotice(
        isZh
          ? `✓ 已从 ${p.name} 自动抓取产品名与定位，可直接生成 6 平台文案！`
          : `✓ Auto-filled from ${p.name} — ready to generate 6-platform launch copy!`
      );
    } catch {
      setImportNotice(isZh ? "抓取超时，请重试" : "Network timeout, please retry");
    } finally {
      setImportingUrl(false);
    }
  };

  const handleRunRoast = async (overrideUrl?: string) => {
    const raw = (overrideUrl ?? roastUrl).trim();
    if (!raw) return;
    const target = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    if (overrideUrl !== undefined) {
      setRoastUrl(target);
    }
    setRoasting(true);
    setRoastError(null);
    trackFunnelEvent("roast_started", { locale });
    try {
      const res = await fetch("/api/launch/roast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: target, locale }),
      });
      if (res.status === 401) {
        window.dispatchEvent(new CustomEvent("ihcv:open-auth"));
        setRoastError(
          isZh
            ? "免登录体验次数已用完，登录后免费用户每天可诊断 2 次。"
            : "Guest trial used — sign in free for 2 landing page audits per day."
        );
        return;
      }
      const data = await res.json();
      if (!res.ok || !data.report) {
        setRoastError(
          data.error ||
            (isZh ? "体检失败，请检查网址后重试" : "Roast failed, please check the URL")
        );
        return;
      }
      setRoastReport(data.report as LandingPageRoastReport);
      trackFunnelEvent("roast_completed", {
        score: Number(data.report?.clarityScore ?? 0),
        pageType: String(data.report?.pageType ?? "saas_product"),
      });
    } catch {
      setRoastError(isZh ? "网络异常，请重试" : "Network error, please retry");
    } finally {
      setRoasting(false);
    }
  };

  useEffect(() => {
    if (
      tab === "roast" &&
      initialUrl &&
      initialUrl.trim().length >= 4 &&
      !autoRanInitialRoast.current
    ) {
      autoRanInitialRoast.current = true;
      void handleRunRoast(initialUrl.trim());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, initialUrl]);

  // Pro upgrade notice state
  const [checkoutNotice, setCheckoutNotice] = useState<string | null>(null);

  // Load tracker state from localStorage once on mount, then debounce cloud sync per productName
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
      }
    });
  }, []);

  useEffect(() => {
    if (!userSignedIn || !productName.trim()) return;
    const timer = setTimeout(() => {
      fetch(
        `/api/launch/submissions?product=${encodeURIComponent(productName.trim())}`
      )
        .then((r) => (r.ok ? r.json() : null))
        .then((res) => {
          if (Array.isArray(res?.submissions)) {
            const next: Record<string, SubmissionStatus> = {};
            for (const row of res.submissions) {
              next[row.directory_id] = row.status as SubmissionStatus;
            }
            if (Object.keys(next).length > 0) {
              setStatusMap((prev) => ({ ...prev, ...next }));
            }
          }
        })
        .catch(() => {});
    }, 350);
    return () => clearTimeout(timer);
  }, [userSignedIn, productName]);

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
          productName: productName.trim() || "My Product",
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
    const slugName = (productName.trim() || "my-product")
      .toLowerCase()
      .replace(/\s+/g, "-");
    link.download = `${slugName}-launch-directories.csv`;
    link.click();
  };

  const handleGenerateCopy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productName.trim() || !tagline.trim()) {
      setCopyError(
        isZh
          ? "请先填写上方「当前发布产品」与「一句话定位」（或粘贴官网地址点击「抓取」自动填充）。"
          : "Please enter your product name and one-line tagline above (or paste a URL and click Fetch)."
      );
      return;
    }
    setGeneratingCopy(true);
    setCopyError(null);
    try {
      const res = await fetch("/api/launch/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productName: productName.trim(),
          url: productUrl.trim() || undefined,
          tagline: tagline.trim(),
          targetAudience:
            targetAudience.trim() ||
            (isZh
              ? "独立开发者、创业者与小团队"
              : "Indie hackers, solo founders, and small teams"),
          pricing:
            pricingText.trim() ||
            (isZh ? "免费体验 + Pro 订阅" : "Free tier + Pro"),
          story: story.trim(),
          makerName: makerName.trim() || "Maker",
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
        trackFunnelEvent("copy_generated", { locale });
      }
    } catch {
      setCopyError(
        isZh ? "网络异常，请稍后再试。" : "Network error. Please try again."
      );
    } finally {
      setGeneratingCopy(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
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
            <span>
              {isZh ? "问独立开发 Agent" : "Ask Indie Agent"}
              <span className="hidden sm:inline"> (⌘K)</span>
            </span>
          </button>
        )}
      </div>

      {/* Mode Tabs */}
      <div
        ref={modeTabsRef}
        className="-mx-4 mt-6 flex items-center gap-1.5 overflow-x-auto border-b border-zinc-200 px-4 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:gap-2 sm:overflow-visible sm:px-0 dark:border-white/[0.08]"
      >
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
              "roast",
              Flame,
              isZh ? "落地页诊断" : "Page Audit",
            ],
          ] as const
        ).map(([key, Icon, label]) => (
          <button
            key={key}
            type="button"
            data-tab={key}
            onClick={() => setTab(key)}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold transition-colors sm:px-4",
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
          onSwitchTab={handleSwitchTab}
        />
      )}

      {/* TAB 0.5: Curated Stack, Payments, iOS, AI Cost Control, UI & Skills */}
      {tab === "stack" && (
        <IndieStackPanel isZh={isZh} initialView={stackInitialView} />
      )}

      {/* Shared Product Quick Bar (shown on launch execution tabs) */}
      {(tab === "directories" || tab === "copy") && (
        <div className="mt-4 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-white/[0.08] dark:bg-[#0B0B0F]">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block font-mono text-[10px] font-semibold uppercase text-zinc-500">
                {isZh ? "当前发布产品" : "Active Product"}
              </label>
              <input
                type="text"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder={isZh ? "例如：EchoType" : "e.g. EchoType"}
                className="mt-1 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-base font-bold text-zinc-950 placeholder:text-xs placeholder:font-normal placeholder:text-zinc-400 focus:border-emerald-500/50 focus:outline-none sm:h-9 sm:text-xs dark:border-white/10 dark:bg-black/50 dark:text-white dark:placeholder:text-zinc-500"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] font-semibold uppercase text-zinc-500">
                {isZh ? "官网 / App Store 地址" : "Product / App Store URL"}
              </label>
              <div className="mt-1 flex gap-1.5">
                <input
                  type="url"
                  value={productUrl}
                  onChange={(e) => setProductUrl(e.target.value)}
                  placeholder="https://yourproduct.com"
                  className="h-10 min-w-0 flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3 font-mono text-base text-zinc-900 placeholder:text-xs placeholder:text-zinc-400 focus:border-emerald-500/50 focus:outline-none sm:h-9 sm:text-xs dark:border-white/10 dark:bg-black/50 dark:text-zinc-200 dark:placeholder:text-zinc-500"
                />
                <button
                  type="button"
                  onClick={handleAutoFillFromUrl}
                  disabled={importingUrl || !productUrl.trim()}
                  title={isZh ? "抓取落地页自动填表" : "Auto-fill from URL"}
                  className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-2.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-500/20 disabled:opacity-50 sm:h-9 dark:text-emerald-300"
                >
                  {importingUrl ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Zap className="h-3.5 w-3.5" />
                  )}
                  <span>{isZh ? "抓取" : "Fetch"}</span>
                </button>
              </div>
            </div>
            <div>
              <label className="block font-mono text-[10px] font-semibold uppercase text-zinc-500">
                {isZh ? "一句话定位" : "One-Line Tagline"}
              </label>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder={
                  isZh
                    ? "用一句话说明帮谁解决什么痛点"
                    : "One-sentence value prop solving a painful problem"
                }
                className="mt-1 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-base text-zinc-900 placeholder:text-xs placeholder:text-zinc-400 focus:border-emerald-500/50 focus:outline-none sm:h-9 sm:text-xs dark:border-white/10 dark:bg-black/50 dark:text-zinc-200 dark:placeholder:text-zinc-500"
              />
            </div>
          </div>
          {importNotice && (
            <p className="mt-2.5 font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
              {importNotice}
            </p>
          )}
        </div>
      )}

      {/* TAB 1: 60+ High-DR Launch Directories */}
      {tab === "directories" && (
        <div className="mt-6">
          {checkoutNotice && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs font-medium text-amber-800 dark:text-amber-200">
              <span>{checkoutNotice}</span>
              <div className="flex items-center gap-2">
                <Link
                  href="/pricing"
                  className="inline-flex h-8 items-center rounded-xl bg-amber-400 px-3.5 font-mono text-[11px] font-bold text-zinc-950 hover:bg-amber-300"
                >
                  {isZh ? "查看 Pro 方案 →" : "Upgrade to Pro →"}
                </Link>
                <button
                  type="button"
                  onClick={() => setCheckoutNotice(null)}
                  aria-label="Dismiss notice"
                  className="rounded-lg p-1 text-amber-700 hover:bg-amber-500/15 dark:text-amber-300"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Quick-Fill Copy Capsule */}
          <div className="mb-5 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.04] p-4">
            <div>
              <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                {isZh
                  ? "⚡ 导航站一键填表胶囊（点一下秒复制，逐站粘贴省 2 小时）"
                  : "⚡ Quick-Fill Capsule (1-Click Copy Fields for Any Directory Form)"}
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {(
                  [
                    [
                      "cap_name",
                      isZh ? "产品名" : "Name",
                      productName.trim() || (isZh ? "未填写产品名" : "My Product"),
                    ],
                    [
                      "cap_url",
                      isZh ? "官网 URL" : "URL",
                      productUrl.trim() || "https://yourproduct.com",
                    ],
                    [
                      "cap_short",
                      isZh ? "40字短标语" : "Short Tagline (40c)",
                      (tagline.trim() || productName.trim()).slice(0, 60),
                    ],
                    [
                      "cap_med",
                      isZh ? "140字简介" : "Pitch (140c)",
                      `${productName.trim() || "Product"} — ${tagline.trim() || "Indie SaaS"}. ${isZh ? "面向" : "Built for"} ${targetAudience.trim() || (isZh ? "独立开发者与团队" : "indie hackers & teams")}. ${isZh ? "定价：" : "Pricing: "}${pricingText.trim() || (isZh ? "免费版 + Pro" : "Free + Pro")}.`,
                    ],
                    [
                      "cap_long",
                      isZh ? "500字详述" : "Full Description",
                      `${productName.trim() || "Product"}${productUrl.trim() ? ` (${productUrl.trim()})` : ""}\n\n${tagline.trim()}\n\n${isZh ? "适用人群：" : "Who it's for: "}${targetAudience.trim() || (isZh ? "独立开发者与小团队" : "Indie hackers & small teams")}\n${isZh ? "定价模式：" : "Pricing: "}${pricingText.trim() || (isZh ? "免费体验 + Pro" : "Free tier + Pro")}${story.trim() ? `\n${isZh ? "创作背景：" : "Story: "}${story.trim()}` : ""}`,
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
                className="h-10 w-full rounded-xl border border-zinc-200 bg-white pl-8 pr-3 text-base text-zinc-900 placeholder:text-xs focus:border-emerald-500/50 focus:outline-none sm:h-9 sm:text-xs dark:border-white/10 dark:bg-[#0B0B0F] dark:text-white"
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
                placeholder={
                  isZh
                    ? "例如：独立开发者、出海创业者与小团队"
                    : "e.g. Indie hackers, solo founders, and small teams"
                }
                className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-base text-zinc-900 placeholder:text-xs placeholder:text-zinc-400 focus:border-emerald-500/50 focus:outline-none sm:text-xs dark:border-white/10 dark:bg-black/50 dark:text-white dark:placeholder:text-zinc-500"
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
                  placeholder={
                    isZh ? "例如：免费版 + $9/月 Pro" : "e.g. Free tier + $19/mo Pro"
                  }
                  className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-base text-zinc-900 placeholder:text-xs placeholder:text-zinc-400 focus:border-emerald-500/50 focus:outline-none sm:text-xs dark:border-white/10 dark:bg-black/50 dark:text-white dark:placeholder:text-zinc-500"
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
                  placeholder={isZh ? "例如：Talljack" : "e.g. Alex"}
                  className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-base text-zinc-900 placeholder:text-xs placeholder:text-zinc-400 focus:border-emerald-500/50 focus:outline-none sm:text-xs dark:border-white/10 dark:bg-black/50 dark:text-white dark:placeholder:text-zinc-500"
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
                className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-base text-zinc-900 placeholder:text-xs placeholder:text-zinc-400 focus:border-emerald-500/50 focus:outline-none sm:text-xs dark:border-white/10 dark:bg-black/50 dark:text-white dark:placeholder:text-zinc-500"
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
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-zinc-950 px-5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500 disabled:shadow-none dark:bg-emerald-400 dark:text-zinc-950 dark:shadow-[0_0_20px_rgba(52,211,153,0.3)] dark:hover:bg-emerald-300 dark:disabled:bg-white/10 dark:disabled:text-zinc-500"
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

      {/* TAB 3: $0 -> $1 Landing Page 5-Second Audit */}
      {tab === "roast" && (
        <div className="mt-6 space-y-5">
          <div className="rounded-3xl border border-zinc-200 bg-white p-6 dark:border-white/[0.08] dark:bg-[#0B0B0F]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                  <Sparkles className="h-3 w-3" />
                  <span>{isZh ? "$0 → $1 转化诊断" : "$0 → $1 CONVERSION AUDIT"}</span>
                </div>
                <h2 className="mt-2 text-lg font-extrabold text-zinc-950 dark:text-white">
                  {isZh
                    ? "落地页 5 秒转化诊断：为什么来了流量没人付费？"
                    : "5-Second Landing Page Audit: Find Why Visitors Don't Convert"}
                </h2>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  {isZh
                    ? "免登录即可免费体验 1 次！粘贴你的产品网址，输出首屏清晰度评分、3 套 Hero 改写、信任缺失清单与定价建议。"
                    : "Try 1 free audit without signing in. Paste your URL for a 5-second clarity score, 3 Hero rewrites, trust gaps & pricing advice."}
                </p>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleRunRoast();
              }}
              className="mt-4 flex flex-col gap-2.5 sm:flex-row"
            >
              <div className="relative flex min-w-0 flex-1 items-center">
                <input
                  type="text"
                  inputMode="url"
                  value={roastUrl}
                  onChange={(e) => setRoastUrl(e.target.value)}
                  placeholder="https://yourproduct.com"
                  aria-label={isZh ? "产品落地页网址" : "Landing page URL"}
                  className="h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 pl-3.5 pr-9 font-mono text-base text-zinc-900 placeholder:text-xs placeholder:text-zinc-400 focus:border-emerald-500/50 focus:outline-none sm:text-xs dark:border-white/10 dark:bg-black/50 dark:text-white dark:placeholder:text-zinc-500"
                />
                {roastUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setRoastUrl("");
                      setRoastError(null);
                    }}
                    aria-label={isZh ? "清空网址" : "Clear URL"}
                    className="absolute right-2.5 inline-flex h-6 w-6 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-200/70 hover:text-zinc-700 dark:hover:bg-white/10 dark:hover:text-zinc-200"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                disabled={roasting || !roastUrl.trim()}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-zinc-950 px-5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500 disabled:shadow-none dark:bg-emerald-400 dark:text-zinc-950 dark:shadow-[0_0_24px_rgba(52,211,153,0.28)] dark:hover:bg-emerald-300 dark:disabled:bg-white/10 dark:disabled:text-zinc-500"
              >
                {roasting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                <span>
                  {roasting
                    ? isZh
                      ? "正在抓取并诊断页面..."
                      : "Auditing your page..."
                    : isZh
                      ? "开始 5 秒转化诊断"
                      : "Run 5s Page Audit"}
                </span>
              </button>
            </form>

            {/* Quick 1-click sample URLs */}
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-500">
              <span>{isZh ? "快速试测：" : "Try a sample:"}</span>
              {["https://linear.app", "https://cal.com", "https://indiehackers.cv"].map(
                (sample) => (
                  <button
                    key={sample}
                    type="button"
                    disabled={roasting}
                    onClick={() => void handleRunRoast(sample)}
                    className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[10px] text-zinc-600 transition-colors hover:border-emerald-500/40 hover:text-emerald-700 disabled:opacity-50 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-400 dark:hover:text-emerald-300"
                  >
                    {sample.replace(/^https:\/\//, "")}
                  </button>
                )
              )}
            </div>

            {roastError && (
              <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-700 dark:text-amber-300">
                {roastError}
              </div>
            )}
          </div>

          {roastReport && (
            <div className="space-y-4">
              {roastReport.thinHtml && (
                <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                  <span>
                    {isZh
                      ? "提示：该页面静态 HTML 文本极少（可能依赖客户端 JS 渲染），以下诊断仅基于首屏可抓取内容；建议同时检查 SSR / SEO 可索引性。"
                      : "Note: Minimal static HTML text was returned (likely a client-rendered SPA). This audit reflects what crawlers see — consider checking SSR/SEO indexability."}
                  </span>
                </div>
              )}

              {/* Score + Key Verdict + Detected Signals */}
              <div className="rounded-3xl border border-zinc-200 bg-white p-6 dark:border-white/[0.08] dark:bg-[#0B0B0F]">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-4">
                    <div
                      className={cn(
                        "flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl border font-mono",
                        roastReport.clarityScore >= 75
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-500"
                          : roastReport.clarityScore >= 55
                            ? "border-amber-500/40 bg-amber-500/10 text-amber-500"
                            : "border-rose-500/40 bg-rose-500/10 text-rose-500"
                      )}
                    >
                      <span className="text-2xl font-extrabold leading-none">
                        {roastReport.clarityScore}
                      </span>
                      <span className="mt-0.5 text-[10px] opacity-75">/ 100</span>
                    </div>
                    {roastReport.ogImage && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={roastReport.ogImage}
                        alt="Site OG preview"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                        className="hidden h-16 w-28 shrink-0 rounded-xl border border-zinc-200 object-cover sm:block dark:border-white/10"
                      />
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                          {isZh ? "核心转化诊断" : "KEY CONVERSION VERDICT"}
                        </span>
                        {roastReport.pageType && (
                          <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                            {roastReport.pageType === "portfolio_blog"
                              ? isZh
                                ? "个人主页 / 作品集"
                                : "Portfolio & Blog"
                              : roastReport.pageType === "open_source_tool"
                                ? isZh
                                  ? "开源 / 免费工具"
                                  : "Open-Source Tool"
                                : roastReport.pageType === "mobile_app"
                                  ? isZh
                                    ? "原生 App 官网"
                                    : "Native App"
                                  : isZh
                                    ? "SaaS 产品页"
                                    : "SaaS Product"}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm font-bold text-zinc-950 dark:text-white">
                        {roastReport.verdict}
                      </p>
                      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                        <span className="font-semibold">
                          {isZh ? "陌生人 5 秒印象：" : "5-sec stranger take: "}
                        </span>
                        {roastReport.fiveSecondSummary}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        let host = roastReport.url;
                        try {
                          host = new URL(roastReport.url).hostname.replace(/^www\./, "");
                        } catch {
                          // keep raw
                        }
                        const shortVerdict = roastReport.verdict.slice(0, 95);
                        const tweetText = isZh
                          ? `刚用 indiehackers.cv 测了 ${host} 的落地页，5 秒清晰度拿了 ${roastReport.clarityScore}/100 分。\n\n核心诊断：「${shortVerdict}」\n\n免费免登录测测你的落地页：https://indiehackers.cv/launch?tab=roast`
                          : `Just ran ${host} through the 5-second landing page audit on indiehackers.cv — scored ${roastReport.clarityScore}/100.\n\nKey verdict: "${shortVerdict}"\n\nAudit yours free (no login): https://indiehackers.cv/launch?tab=roast`;
                        window.open(
                          `https://x.com/intent/tweet?text=${encodeURIComponent(tweetText)}`,
                          "_blank",
                          "noopener,noreferrer"
                        );
                      }}
                      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-zinc-950 px-3 text-xs font-bold text-white transition-colors hover:bg-zinc-800 dark:bg-emerald-400 dark:text-zinc-950 dark:hover:bg-emerald-300"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>{isZh ? "发 X 晒分" : "Share on X"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const md = [
                          `# Landing Page Audit: ${roastReport.url}`,
                          `**Clarity Score**: ${roastReport.clarityScore}/100`,
                          `**Verdict**: ${roastReport.verdict}`,
                          `**5-Second Take**: ${roastReport.fiveSecondSummary}`,
                          ``,
                          `## Hero Rewrites`,
                          ...roastReport.heroRewrites.map(
                            (r, i) => `${i + 1}. [${r.angle}] **${r.headline}** — ${r.subheadline}`
                          ),
                          ``,
                          `## Trust Gaps`,
                          ...roastReport.trustGaps.map(
                            (g) => `- [${g.severity.toUpperCase()}] ${g.issue} -> ${g.fix}`
                          ),
                          ``,
                          `## Pricing Advice`,
                          roastReport.pricingAdvice,
                          ``,
                          `## Top 3 Quick Wins`,
                          ...roastReport.quickWins.map((w, i) => `${i + 1}. ${w}`),
                        ].join("\n");
                        await navigator.clipboard.writeText(md);
                        setCopiedKey("roast-md");
                        setTimeout(() => setCopiedKey(null), 1800);
                      }}
                      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-xs font-semibold text-zinc-700 hover:border-emerald-500/40 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200"
                    >
                      {copiedKey === "roast-md" ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{isZh ? "复制 Markdown 报告" : "Copy Markdown"}</span>
                    </button>
                  </div>
                </div>

                {/* Detected Conversion Signals (hide SaaS-only signals on non-SaaS portfolio/OSS pages when absent) */}
                <div className="mt-4 flex flex-wrap gap-2 border-t border-zinc-100 pt-4 dark:border-white/[0.06]">
                  {(
                    [
                      ["hasPricing", isZh ? "定价露出" : "Pricing", false],
                      ["hasDemoVisual", isZh ? "演示截图/视频" : "Visual Demo", true],
                      ["hasSocialProof", isZh ? "用户背书" : "Social Proof", true],
                      ["hasNewsletter", isZh ? "邮件订阅" : "Newsletter", false],
                      ["hasRefundPolicy", isZh ? "退款保障" : "Refund Guarantee", false],
                      ["hasFaq", isZh ? "常见问题 FAQ" : "FAQ", false],
                    ] as const
                  )
                    .filter(([key, , alwaysShow]) => {
                      if (alwaysShow) return true;
                      if (key === "hasNewsletter") {
                        return (
                          roastReport.pageType === "portfolio_blog" ||
                          Boolean(roastReport.detectedSignals.hasNewsletter)
                        );
                      }
                      if (
                        roastReport.pageType === "portfolio_blog" ||
                        roastReport.pageType === "open_source_tool"
                      ) {
                        return Boolean(roastReport.detectedSignals[key]);
                      }
                      return true;
                    })
                    .map(([key, label]) => {
                      const ok = Boolean(roastReport.detectedSignals[key]);
                      return (
                        <span
                          key={key}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[11px] font-semibold",
                            ok
                              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                              : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                          )}
                        >
                          <span>{ok ? "✓" : "✕"}</span>
                          <span>{label}</span>
                        </span>
                      );
                    })}
                </div>
              </div>

              {/* 3 Copy-Paste Hero Rewrites */}
              <div className="rounded-3xl border border-zinc-200 bg-white p-6 dark:border-white/[0.08] dark:bg-[#0B0B0F]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    {isZh
                      ? "✨ 3 套直接可抄的首屏 Hero 标题重写"
                      : "✨ 3 Copy-Paste Hero Rewrites"}
                  </h3>
                  {roastReport.heroRewrites[0] &&
                    (isPro ? (
                      <button
                        type="button"
                        onClick={async () => {
                          const top = roastReport.heroRewrites[0];
                          const tsx = `<section className="mx-auto max-w-4xl px-4 py-20 text-center">\n  <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">\n    ${top.headline}\n  </h1>\n  <p className="mx-auto mt-4 max-w-2xl text-base text-zinc-600 dark:text-zinc-400">\n    ${top.subheadline}\n  </p>\n  <div className="mt-8 flex flex-wrap items-center justify-center gap-3">\n    <a href="#pricing" className="rounded-xl bg-emerald-500 px-6 py-3 text-sm font-bold text-zinc-950 hover:bg-emerald-400">\n      ${isZh ? "立即免费试用 →" : "Start Free Trial →"}\n    </a>\n  </div>\n</section>`;
                          await navigator.clipboard.writeText(tsx);
                          setCopiedKey("pro-hero-tsx");
                          trackFunnelEvent("pro_hero_code_copied");
                          setTimeout(() => setCopiedKey(null), 1800);
                        }}
                        className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 font-mono text-[11px] font-bold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                      >
                        {copiedKey === "pro-hero-tsx" ? (
                          <Check className="h-3 w-3" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        <span>
                          {copiedKey === "pro-hero-tsx"
                            ? isZh
                              ? "已复制 Hero TSX"
                              : "Copied Hero TSX"
                            : isZh
                              ? "一键复制优化版 Hero TSX"
                              : "Copy Optimized Hero TSX"}
                        </span>
                      </button>
                    ) : (
                      <Link
                        href="/pricing"
                        onClick={() => trackFunnelEvent("pro_hero_code_gated")}
                        className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 font-mono text-[11px] font-bold text-amber-700 hover:bg-amber-500/20 dark:text-amber-300"
                      >
                        <Crown className="h-3 w-3" />
                        <span>
                          {isZh
                            ? "Pro 一键导出优化版 Hero TSX →"
                            : "Pro: Export Optimized Hero TSX →"}
                        </span>
                      </Link>
                    ))}
                </div>
                <div className="mt-4 grid gap-3 md:grid-cols-3">
                  {roastReport.heroRewrites.map((rw, idx) => {
                    const copyText = `${rw.headline}\n${rw.subheadline}`;
                    const key = `roast-rw-${idx}`;
                    return (
                      <div
                        key={key}
                        className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-white/[0.08] dark:bg-white/[0.025]"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                              {rw.angle}
                            </span>
                            <button
                              type="button"
                              onClick={async () => {
                                await navigator.clipboard.writeText(copyText);
                                setCopiedKey(key);
                                setTimeout(() => setCopiedKey(null), 1500);
                              }}
                              aria-label="Copy Hero rewrite"
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 hover:border-emerald-500/40 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300"
                            >
                              {copiedKey === key ? (
                                <Check className="h-3.5 w-3.5 text-emerald-400" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                          <p className="mt-2.5 text-sm font-extrabold leading-snug text-zinc-950 dark:text-white">
                            {rw.headline}
                          </p>
                          <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                            {rw.subheadline}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Trust Gaps + Pricing & Quick Wins */}
              <div className="grid gap-4 lg:grid-cols-12">
                <div className="rounded-3xl border border-zinc-200 bg-white p-6 lg:col-span-7 dark:border-white/[0.08] dark:bg-[#0B0B0F]">
                  <h3 className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-rose-500">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>{isZh ? "信任赤字与流失漏洞" : "Trust & Conversion Gaps"}</span>
                  </h3>
                  <div className="mt-3.5 space-y-2.5">
                    {roastReport.trustGaps.map((gap, i) => (
                      <div
                        key={i}
                        className="rounded-2xl border border-zinc-200/80 bg-zinc-50/60 p-3.5 dark:border-white/[0.08] dark:bg-white/[0.02]"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              "rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase",
                              gap.severity === "high"
                                ? "bg-rose-500/15 text-rose-600 dark:text-rose-300"
                                : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                            )}
                          >
                            {gap.severity === "high" ? "P0" : "P1"}
                          </span>
                          <span className="text-xs font-bold text-zinc-900 dark:text-white">
                            {gap.issue}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                          → {gap.fix}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-4 lg:col-span-5">
                  <div className="rounded-3xl border border-zinc-200 bg-white p-6 dark:border-white/[0.08] dark:bg-[#0B0B0F]">
                    <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-amber-500">
                      {roastReport.pageType === "portfolio_blog" ||
                      roastReport.pageType === "open_source_tool"
                        ? isZh
                          ? "🎯 变现与导流建议"
                          : "🎯 Funnel & Monetization Advice"
                        : isZh
                          ? "💰 冷启动定价建议"
                          : "💰 Cold-Start Pricing Advice"}
                    </h3>
                    <p className="mt-2.5 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                      {roastReport.pricingAdvice}
                    </p>
                  </div>

                  <div className="rounded-3xl border border-zinc-200 bg-white p-6 dark:border-white/[0.08] dark:bg-[#0B0B0F]">
                    <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-500">
                      {isZh ? "⚡ 今天 30 分钟内必改 3 项" : "⚡ Top 3 Quick Wins Today"}
                    </h3>
                    <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                      {roastReport.quickWins.map((win, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-0.5 font-mono text-[11px] font-bold text-emerald-500">
                            0{idx + 1}
                          </span>
                          <span>{win}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
