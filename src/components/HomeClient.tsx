"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Flame,
  GitCommitHorizontal,
  HelpCircle,
  Layers,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Trophy,
  Users,
} from "lucide-react";
import type { MakerProduct, MakerProfile, SponsorSlotItem } from "@/types/profile";
import type { StoryEntry } from "@/lib/stories";
import { useI18n } from "@/lib/i18n/context";
import { cn, formatMrr, slugifyUsername } from "@/lib/utils";
import { SpotlightCard } from "@/components/SpotlightCard";
import { NewsletterCard } from "@/components/NewsletterCard";
import { ProductIcon } from "@/components/ProductIcon";

type DirectoryMode = "projects" | "shippers" | "leaderboard" | "makers";
type ProjectMrrFilter = "all" | "verified" | "1k_5k" | "5k_20k" | "20k_plus" | "exits" | "ai" | "saved";
type FilterMode = "all" | "verified" | "curated" | "exits" | "hire" | "for_sale";
type SortMode = "mrr" | "commits" | "products";
type ViewMode = "grid" | "table";

function MiniSparkline({
  data,
  id,
}: {
  data: { month: string; mrr: number }[];
  id: string;
}) {
  if (data.length < 2) return null;
  const max = Math.max(...data.map((d) => d.mrr), 1);
  const min = Math.min(...data.map((d) => d.mrr), 0);
  const range = Math.max(max - min, 1);
  const width = 96;
  const height = 30;
  const points = data
    .map((d, i) => {
      const x = (i / (data.length - 1)) * width;
      const y = height - ((d.mrr - min) / range) * (height - 8) - 4;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  const area = `0,${height} ${points} ${width},${height}`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`spark-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#34D399" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#34D399" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={area} fill={`url(#spark-${id})`} />
      <polyline
        fill="none"
        stroke="#34D399"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

export function HomeClient({
  makers,
  stories = [],
  sponsorSlots = [],
}: {
  makers: MakerProfile[];
  stories?: StoryEntry[];
  sponsorSlots?: SponsorSlotItem[];
}) {
  const { dict, tText, locale } = useI18n();
  const isZh = locale === "zh";
  const router = useRouter();
  const [claimInput, setClaimInput] = useState("");
  const [heroCardMode, setHeroCardMode] = useState<"shipping" | "revenue">("revenue");
  const [peerTier, setPeerTier] = useState<"all" | "zero" | "sub1k" | "1k_10k" | "10k_plus">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [directoryMode, setDirectoryMode] = useState<DirectoryMode>("projects");
  const [projectFilter, setProjectFilter] = useState<ProjectMrrFilter>("all");
  const [visibleProjectsCount, setVisibleProjectsCount] = useState(12);
  const [filter, setFilter] = useState<FilterMode>("all");
  const [sortBy, setSortBy] = useState<SortMode>("mrr");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [savedProjects, setSavedProjects] = useState<string[]>([]);
  const [shipFeed, setShipFeed] = useState<
    {
      id: string;
      username: string;
      name: string;
      weekLabel: string;
      mrrCurrent: number;
      mrrDelta: number;
      commitsCount: number;
      activeRepos: string[];
      verified: boolean;
      highlight: string;
      streakWeeks: number;
      kudosCount: number;
      createdAt: string;
    }[]
  >([]);
  const [kudosVoted, setKudosVoted] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let localSaved: string[] = [];
    try {
      const raw = localStorage.getItem("ihcv_saved_projects_v1");
      if (raw) localSaved = JSON.parse(raw);
      if (Array.isArray(localSaved)) setSavedProjects(localSaved);
    } catch {
      // ignore
    }
    fetch("/api/bookmarks")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.signedIn && Array.isArray(d.bookmarks?.projects)) {
          const merged = Array.from(
            new Set([...d.bookmarks.projects, ...localSaved])
          );
          setSavedProjects(merged);
          try {
            localStorage.setItem("ihcv_saved_projects_v1", JSON.stringify(merged));
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (directoryMode !== "shippers" || shipFeed.length > 0) return;
    fetch("/api/ship-feed")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.posts)) setShipFeed(d.posts);
      })
      .catch(() => {});
  }, [directoryMode, shipFeed.length]);

  const toggleSaveProject = (projectKey: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSavedProjects((prev) => {
      const next = prev.includes(projectKey)
        ? prev.filter((k) => k !== projectKey)
        : [projectKey, ...prev];
      try {
        localStorage.setItem("ihcv_saved_projects_v1", JSON.stringify(next));
      } catch {
        // ignore
      }
      fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projects: next }),
      }).catch(() => {});
      return next;
    });
  };

  const handleGiveKudos = async (postId: string) => {
    if (kudosVoted[postId]) return;
    setKudosVoted((prev) => ({ ...prev, [postId]: true }));
    setShipFeed((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, kudosCount: (p.kudosCount || 0) + 1 } : p
      )
    );
    try {
      const res = await fetch("/api/ship-feed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "kudos", postId }),
      });
      if (res.ok) {
        const d = await res.json();
        if (typeof d.kudosCount === "number") {
          setShipFeed((prev) =>
            prev.map((p) =>
              p.id === postId ? { ...p, kudosCount: d.kudosCount } : p
            )
          );
        }
      }
    } catch {
      // ignore
    }
  };

  const sanitizedClaim = slugifyUsername(claimInput);
  const previewHandle = sanitizedClaim || "yourname";

  const existingMatch = useMemo(
    () =>
      sanitizedClaim
        ? makers.find((m) => m.username.toLowerCase() === sanitizedClaim)
        : undefined,
    [makers, sanitizedClaim]
  );

  const handleClaimSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = sanitizedClaim || "maker";
    router.push(`/dashboard?claim=${encodeURIComponent(target)}`);
  };

  const totalMrr = useMemo(
    () => makers.reduce((acc, m) => acc + m.totalMrr, 0),
    [makers]
  );
  const totalProducts = useMemo(
    () => makers.reduce((acc, m) => acc + m.products.length, 0),
    [makers]
  );

  const filteredMakers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matched = makers.filter((m) => {
      if (filter === "verified" && m.revenueSource === "public_reported") {
        return false;
      }
      if (filter === "curated" && !m.isCurated) return false;
      if (
        filter === "exits" &&
        !m.products.some((p) => p.status === "acquired")
      ) {
        return false;
      }
      if (
        filter === "hire" &&
        m.status !== "open_to_work" &&
        m.status !== "seeking_cofounder"
      ) {
        return false;
      }
      if (
        filter === "for_sale" &&
        m.status !== "open_to_acquire" &&
        !m.products.some((p) => p.forSale)
      ) {
        return false;
      }
      if (peerTier === "zero" && m.totalMrr > 0) return false;
      if (peerTier === "sub1k" && (m.totalMrr <= 0 || m.totalMrr >= 1000)) return false;
      if (peerTier === "1k_10k" && (m.totalMrr < 1000 || m.totalMrr >= 10000)) return false;
      if (peerTier === "10k_plus" && m.totalMrr < 10000) return false;
      if (!q) return true;
      const haystack = [
        m.name,
        m.username,
        m.tagline.en,
        m.tagline.zh,
        ...m.techStack,
        ...m.products.map((p) => p.name),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });

    return [...matched].sort((a, b) => {
      if (sortBy === "commits") {
        return (
          b.githubStats.contributionsLastYear -
          a.githubStats.contributionsLastYear
        );
      }
      if (sortBy === "products") {
        return b.products.length - a.products.length;
      }
      return b.totalMrr - a.totalMrr;
    });
  }, [makers, searchQuery, filter, sortBy, peerTier]);

  // Flatten all collected profitable indie projects across makers & Supabase-published stories
  const allProjects = useMemo(() => {
    const seen = new Set<string>();
    const freshDaily: {
      product: MakerProduct;
      maker: MakerProfile;
      storySlug?: string;
      isFresh?: boolean;
    }[] = [];
    const rest: {
      product: MakerProduct;
      maker: MakerProfile;
      storySlug?: string;
      isFresh?: boolean;
    }[] = [];

    const pushFromMaker = (
      m: MakerProfile,
      storySlug?: string,
      isFresh = false
    ) => {
      for (const p of m.products) {
        if (p.status === "graveyard") continue;
        const key = `${m.username.toLowerCase()}::${p.name.toLowerCase()}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const item = {
          product: p,
          maker: m,
          storySlug: storySlug || m.story?.slug,
          isFresh,
        };
        if (isFresh && freshDaily.length < 3) {
          freshDaily.push(item);
        } else {
          rest.push(item);
        }
      }
    };

    for (const entry of stories) {
      pushFromMaker(entry.maker, entry.story.slug, entry.source === "supabase");
    }
    for (const m of makers) {
      pushFromMaker(m, m.story?.slug, false);
    }

    return [...freshDaily, ...rest.sort((a, b) => b.product.mrr - a.product.mrr)];
  }, [makers, stories]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allProjects.filter(({ product, maker }) => {
      if (projectFilter === "1k_5k" && (product.mrr < 1000 || product.mrr > 5000)) {
        return false;
      }
      if (
        projectFilter === "5k_20k" &&
        (product.mrr <= 5000 || product.mrr > 20000)
      ) {
        return false;
      }
      if (projectFilter === "verified" && maker.revenueSource === "public_reported") {
        return false;
      }
      if (
        projectFilter === "saved" &&
        !savedProjects.includes(`${maker.username}:${product.id}`)
      ) {
        return false;
      }
      if (projectFilter === "20k_plus" && product.mrr <= 20000) return false;
      if (projectFilter === "exits" && product.status !== "acquired") return false;
      if (projectFilter === "ai") {
        const aiText = `${product.name} ${product.tagline.en} ${product.tagline.zh} ${product.techStack.join(" ")}`.toLowerCase();
        if (!/(ai|gpt|llm|openai|claude|flux|whisper|agent|midjourney)/i.test(aiText)) {
          return false;
        }
      }
      if (!q) return true;
      const hay = [
        product.name,
        product.tagline.en,
        product.tagline.zh,
        maker.name,
        maker.username,
        ...product.techStack,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [allProjects, projectFilter, searchQuery, savedProjects]);

  const featuredStories = useMemo(() => stories.slice(0, 4), [stories]);

  return (
    <div className="pb-24">
      {/* Hero with Live Interactive Bento Preview */}
      <section className="relative overflow-hidden border-b border-zinc-200/80 bg-white dark:border-white/[0.08] dark:bg-[#050507]">
        {/* Architectural grid + ambient emerald/cyan glows */}
        <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-70" />
        <div className="animate-pulse-slow pointer-events-none absolute -top-24 left-1/2 h-[420px] w-[760px] -translate-x-1/2 rounded-full bg-emerald-500/12 blur-[120px]" />
        <div className="pointer-events-none absolute right-0 top-1/3 h-[280px] w-[380px] rounded-full bg-cyan-500/10 blur-[110px]" />

        <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 lg:py-20">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left: Pitch & Vanity URL Claim */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_#34D399] dark:bg-emerald-400" />
                <span>{dict.hero.badge}</span>
              </div>

              <h1 className="mt-6 text-4xl font-bold tracking-tight text-zinc-950 sm:text-5xl lg:text-[56px] lg:leading-[1.06] dark:text-white">
                {dict.hero.titleLine1}
                <br />
                <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 bg-clip-text text-transparent dark:from-emerald-300 dark:via-teal-300 dark:to-cyan-300">
                  {dict.hero.titleLine2}
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-400">
                {dict.hero.subtitle}
              </p>

              {/* Vanity URL Claim Bar */}
              <form
                onSubmit={handleClaimSubmit}
                className="glow-emerald mt-8 flex max-w-xl flex-col gap-2 rounded-2xl border border-zinc-200 bg-white/95 p-2 backdrop-blur-xl sm:flex-row sm:items-center dark:border-white/15 dark:bg-[#0C0C10]/90"
              >
                <div className="flex flex-1 items-center px-3 py-2">
                  <span className="select-none font-mono text-sm font-medium text-zinc-400 dark:text-zinc-500">
                    indiehackers.cv/
                  </span>
                  <input
                    type="text"
                    value={claimInput}
                    onChange={(e) => setClaimInput(e.target.value)}
                    placeholder={dict.hero.inputPlaceholder}
                    aria-label="Username"
                    className="w-full bg-transparent font-mono text-sm font-bold text-emerald-700 placeholder:text-zinc-300 focus:outline-none dark:text-emerald-300 dark:placeholder:text-zinc-600"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-zinc-950 px-5 text-sm font-bold text-white shadow-sm transition-all hover:bg-zinc-800 dark:bg-emerald-400 dark:text-zinc-950 dark:shadow-[0_0_25px_rgba(52,211,153,0.35)] dark:hover:bg-emerald-300"
                >
                  <span>{dict.hero.claimBtn}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              {sanitizedClaim ? (
                <div className="mt-3 font-mono text-xs">
                  {existingMatch ? (
                    <span className="text-amber-700 dark:text-amber-300">
                      indiehackers.cv/{sanitizedClaim} —{" "}
                      <Link
                        href={`/${existingMatch.username}`}
                        className="underline hover:text-amber-900 dark:hover:text-amber-200"
                      >
                        {existingMatch.isCurated
                          ? locale === "zh"
                            ? "名人堂履历已存在（查看或认领 →）"
                            : "Curated profile exists (View or Claim →)"
                          : locale === "zh"
                            ? "已被占用（查看 →）"
                            : "Already taken (View →)"}
                      </Link>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      indiehackers.cv/{sanitizedClaim}{" "}
                      {locale === "zh" ? "可立即抢注！" : "is available!"}
                    </span>
                  )}
                </div>
              ) : (
                <div className="mt-3.5 space-y-2.5">
                  <p className="text-xs text-zinc-500">
                    {dict.hero.subHint}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href="/launch"
                      className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white/90 px-3 py-1 text-[11px] font-semibold text-zinc-700 transition-colors hover:border-emerald-500/40 hover:text-emerald-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:text-emerald-300"
                    >
                      <span>{locale === "zh" ? "🧭 新手 24 课 & 工具箱" : "🧭 24-Lesson Toolkit"}</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() =>
                        window.dispatchEvent(new Event("ihcv:open-agent"))
                      }
                      className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-500/15 dark:text-emerald-300"
                    >
                      <span>{locale === "zh" ? "✨ 问独立开发 Agent" : "✨ Ask Indie Agent"}</span>
                    </button>
                    <Link
                      href="/for-sale"
                      className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white/90 px-3 py-1 text-[11px] font-semibold text-zinc-700 transition-colors hover:border-amber-500/40 hover:text-amber-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:text-amber-300"
                    >
                      <span>{locale === "zh" ? "🏷️ 待售项目广场" : "🏷️ For-Sale Deals"}</span>
                    </Link>
                  </div>
                </div>
              )}

              {/* Metrics Strip */}
              <div className="mt-10 grid max-w-lg grid-cols-3 gap-6 border-t border-zinc-200 pt-6 dark:border-white/[0.08]">
                <div>
                  <div className="font-mono text-2xl font-bold text-zinc-950 dark:text-white">
                    {makers.length}+
                  </div>
                  <div className="mt-0.5 text-[11px] text-zinc-500">
                    {dict.hero.statsMakers}
                  </div>
                </div>
                <div>
                  <div className="font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                    {formatMrr(totalMrr)}
                  </div>
                  <div className="mt-0.5 text-[11px] text-zinc-500">
                    {dict.hero.statsMrr}
                  </div>
                </div>
                <div>
                  <div className="font-mono text-2xl font-bold text-zinc-950 dark:text-white">
                    {totalProducts}+
                  </div>
                  <div className="mt-0.5 text-[11px] text-zinc-500">
                    {dict.hero.statsProducts}
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Live Interactive Bento Preview Card */}
            <div className="lg:col-span-5">
              <div className="animate-float-subtle relative">
                <div className="pointer-events-none absolute -inset-3 rounded-[32px] bg-gradient-to-tr from-emerald-500/20 via-transparent to-cyan-500/20 blur-xl" />
                <div className="relative rounded-3xl border border-white/15 bg-[#0C0C11]/95 p-5 shadow-2xl shadow-black/80 backdrop-blur-xl">
                  {/* Fake browser / terminal chrome */}
                  <div className="mb-4 flex items-center justify-between border-b border-white/[0.08] pb-3">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
                      <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
                      <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
                    </div>
                    <div className="rounded-md border border-white/10 bg-black/50 px-2.5 py-0.5 font-mono text-[11px] text-zinc-300">
                      indiehackers.cv/
                      <span className="text-emerald-400">{previewHandle}</span>
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] text-emerald-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      LIVE
                    </span>
                  </div>

                  {/* Dual-Mode Toggle: $0 Shipping Streak vs $12.4k Revenue */}
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                      {isZh ? "履历模式预览" : "CV Mode Preview"}
                    </span>
                    <div className="inline-flex rounded-lg border border-white/10 bg-black/50 p-0.5 font-mono text-[10px]">
                      <button
                        type="button"
                        onClick={() => setHeroCardMode("shipping")}
                        className={cn(
                          "rounded-md px-2 py-0.5 font-semibold transition-colors",
                          heroCardMode === "shipping"
                            ? "bg-cyan-500/25 text-cyan-300"
                            : "text-zinc-400 hover:text-zinc-200"
                        )}
                      >
                        {isZh ? "$0 连更模式" : "$0 Ship Mode"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setHeroCardMode("revenue")}
                        className={cn(
                          "rounded-md px-2 py-0.5 font-semibold transition-colors",
                          heroCardMode === "revenue"
                            ? "bg-emerald-500/25 text-emerald-300"
                            : "text-zinc-400 hover:text-zinc-200"
                        )}
                      >
                        {isZh ? "$12.4k 营收" : "$12.4k MRR"}
                      </button>
                    </div>
                  </div>

                  {/* Mini Bento Identity */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 font-mono text-sm font-black text-zinc-950">
                        {previewHandle.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5 text-sm font-bold text-white">
                          <span>@{previewHandle}</span>
                          <BadgeCheck className="h-4 w-4 text-emerald-400" />
                        </div>
                        <div className="text-[11px] text-zinc-400">
                          {heroCardMode === "shipping"
                            ? isZh
                              ? "独立新人 · 连续交付 8 周"
                              : "Indie Builder · 8-Week Ship Streak"
                            : "Solo Founder · Building in Public"}
                        </div>
                      </div>
                    </div>
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold",
                        heroCardMode === "shipping"
                          ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-300"
                          : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                      )}
                    >
                      {heroCardMode === "shipping"
                        ? isZh
                          ? "🔥 8 周连更"
                          : "🔥 8w Streak"
                        : "Stripe Verified"}
                    </span>
                  </div>

                  {/* Mini Bento MRR / Shipping + Heatmap Grid */}
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5">
                      <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                        {heroCardMode === "shipping"
                          ? isZh
                            ? "Waitlist 预约"
                            : "MVP Waitlist"
                          : "Verified MRR"}
                      </div>
                      <div
                        className={cn(
                          "mt-1 font-mono text-2xl font-bold",
                          heroCardMode === "shipping"
                            ? "text-cyan-400"
                            : "text-emerald-400"
                        )}
                      >
                        {heroCardMode === "shipping" ? "142" : "$12.4k"}
                      </div>
                      <div
                        className={cn(
                          "mt-1 font-mono text-[10px]",
                          heroCardMode === "shipping"
                            ? "text-cyan-300/80"
                            : "text-emerald-300/80"
                        )}
                      >
                        {heroCardMode === "shipping"
                          ? isZh
                            ? "本周 +38 预约 · 隐藏 $0"
                            : "+38 this wk · $0 hidden"
                          : "+24% MoM ↑"}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5">
                      <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                        Shipping Streak
                      </div>
                      <div className="mt-2 grid grid-cols-7 gap-1">
                        {[
                          1, 3, 2, 4, 2, 1, 3, 0, 2, 4, 3, 2, 4, 3, 2, 3, 4, 4,
                          2, 3, 4,
                        ].map((lvl, idx) => (
                          <span
                            key={idx}
                            className={cn(
                              "h-2.5 w-2.5 rounded-[2px]",
                              lvl === 0
                                ? "bg-zinc-800"
                                : lvl === 1
                                  ? "bg-emerald-950"
                                  : lvl === 2
                                    ? "bg-emerald-700"
                                    : lvl === 3
                                      ? "bg-emerald-500"
                                      : "bg-emerald-300"
                            )}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Mini Shipped Products */}
                  <div className="mt-3 space-y-2">
                    <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2">
                      <span className="text-xs font-semibold text-zinc-200">
                        {heroCardMode === "shipping"
                          ? isZh
                            ? "🛠️ IndieNote MVP"
                            : "🛠️ IndieNote MVP"
                          : "⚡ ShipKit Pro"}
                      </span>
                      <span
                        className={cn(
                          "font-mono text-xs font-bold",
                          heroCardMode === "shipping"
                            ? "text-cyan-400"
                            : "text-emerald-400"
                        )}
                      >
                        {heroCardMode === "shipping"
                          ? isZh
                            ? "142 预约 · 连更 8 周"
                            : "142 waitlist · 8w"
                          : "$8.9k/mo"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2">
                      <span className="text-xs font-semibold text-zinc-200">
                        {heroCardMode === "shipping"
                          ? isZh
                            ? "🚀 Waitlist 转化中"
                            : "🚀 Early Access Open"
                          : "📊 PulseMetrics"}
                      </span>
                      <span
                        className={cn(
                          "font-mono text-xs font-bold",
                          heroCardMode === "shipping"
                            ? "text-cyan-400"
                            : "text-emerald-400"
                        )}
                      >
                        {heroCardMode === "shipping"
                          ? isZh
                            ? "Building in Public"
                            : "Building in Public"
                          : "$3.5k/mo"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Profitable Projects Database & Verified Maker Directory */}
      <section id="directory" className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <div className="mb-2 inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>
                {directoryMode === "projects"
                  ? isZh
                    ? "PROFITABLE INDIE PROJECTS · 真实赚钱独立项目库"
                    : "PROFITABLE INDIE PROJECTS DATABASE"
                  : directoryMode === "leaderboard"
                    ? isZh
                      ? "MRR LEADERBOARD · 独立开发者真实收入排行榜"
                      : "VERIFIED INDIE MRR LEADERBOARD"
                    : dict.home.featuredEyebrow}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-white">
                {directoryMode === "projects"
                  ? isZh
                    ? "全球赚钱独立项目库"
                    : "Profitable Indie Projects"
                  : directoryMode === "leaderboard"
                    ? isZh
                      ? "独立开发者收入排行榜"
                      : "Indie Maker MRR Leaderboard"
                    : dict.home.featuredTitle}
              </h2>
              <span className="rounded-full border border-zinc-200 bg-zinc-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-zinc-600 dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-300">
                {directoryMode === "projects" ? allProjects.length : makers.length}
              </span>
            </div>
            <p className="mt-1.5 max-w-xl text-sm text-zinc-600 dark:text-zinc-400">
              {directoryMode === "projects"
                ? isZh
                  ? "按月收入、细分赛道与技术栈筛选真实赚钱的独立产品，点开直达创始人履历与冷启动故事拆解。"
                  : "Filter real revenue-generating indie products by MRR tier, niche, and tech stack — click any card for the founder CV & growth story."
                : directoryMode === "leaderboard"
                  ? isZh
                    ? "按月收入 MRR / 年化 ARR / 代码提交实时排位，每一行直达独立开发者 Bento CV 与深度成长故事。"
                    : "Ranked live by MRR, ARR, and GitHub shipping velocity — jump straight into each maker's Bento CV or growth story."
                  : dict.home.featuredSubtitle}
            </p>
          </div>

          <div className="inline-flex max-w-full self-start overflow-x-auto rounded-xl border border-zinc-200 bg-zinc-100 p-1 lg:self-end dark:border-white/10 dark:bg-white/[0.04]">
            <button
              type="button"
              onClick={() => setDirectoryMode("projects")}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-bold transition-colors",
                directoryMode === "projects"
                  ? "bg-white text-zinc-950 shadow-xs dark:bg-emerald-400 dark:text-zinc-950"
                  : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
              )}
            >
              <Layers className="h-3.5 w-3.5 shrink-0" />
              <span>{isZh ? "赚钱项目" : "Projects"}</span>
            </button>
            <button
              type="button"
              onClick={() => setDirectoryMode("shippers")}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-bold transition-colors",
                directoryMode === "shippers"
                  ? "bg-white text-zinc-950 shadow-xs dark:bg-emerald-400 dark:text-zinc-950"
                  : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
              )}
            >
              <Flame className="h-3.5 w-3.5 shrink-0 text-amber-500" />
              <span>{isZh ? "本周交作业" : "Ship Feed"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDirectoryMode("leaderboard");
                setViewMode("table");
              }}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-bold transition-colors",
                directoryMode === "leaderboard"
                  ? "bg-white text-zinc-950 shadow-xs dark:bg-emerald-400 dark:text-zinc-950"
                  : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
              )}
            >
              <Trophy className="h-3.5 w-3.5 shrink-0" />
              <span>{isZh ? "收入榜" : "Leaderboard"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDirectoryMode("makers");
                setViewMode("grid");
              }}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-bold transition-colors",
                directoryMode === "makers"
                  ? "bg-white text-zinc-950 shadow-xs dark:bg-emerald-400 dark:text-zinc-950"
                  : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
              )}
            >
              <Users className="h-3.5 w-3.5 shrink-0" />
              <span>{isZh ? "开发者 CV" : "Makers"}</span>
            </button>
          </div>
        </div>

        {/* Dedicated Search + Mode Toolbar */}
        <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {directoryMode === "projects" ? (
            <div className="flex flex-wrap items-center gap-2">
              {(() => {
                const verifiedProjectCount = allProjects.filter(
                  (item) => item.maker.revenueSource !== "public_reported"
                ).length;
                const projectPills: [ProjectMrrFilter, string][] = [
                  ["all", isZh ? `全部项目 (${allProjects.length})` : `All (${allProjects.length})`],
                  ...(verifiedProjectCount > 0
                    ? ([
                        [
                          "verified",
                          isZh
                            ? `✓ API 验真 (${verifiedProjectCount})`
                            : `✓ API Verified (${verifiedProjectCount})`,
                        ],
                      ] as [ProjectMrrFilter, string][])
                    : []),
                  ["1k_5k", "$1k – $5k/mo"],
                  ["5k_20k", "$5k – $20k/mo"],
                  ["20k_plus", "$20k+/mo"],
                  ["ai", isZh ? "AI 工具" : "AI Tools"],
                  ["exits", isZh ? "已出售" : "Exited"],
                  ["saved", isZh ? `★ 收藏 (${savedProjects.length})` : `★ Saved (${savedProjects.length})`],
                ];
                return projectPills.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setProjectFilter(key)}
                  className={cn(
                    "whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all",
                    projectFilter === key
                      ? "bg-zinc-950 text-white dark:bg-emerald-400 dark:text-zinc-950 dark:shadow-[0_0_16px_rgba(52,211,153,0.3)]"
                      : "border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-950 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-400 dark:hover:border-white/20 dark:hover:text-white"
                  )}
                >
                  {label}
                </button>
              ));
              })()}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              {(() => {
                const verifiedMakerCount = makers.filter(
                  (m) => m.revenueSource !== "public_reported"
                ).length;
                const forSaleCount = makers.filter((m) =>
                  m.products.some((p) => p.forSale && !p.hidden)
                ).length;
                const makerPills: [FilterMode, string][] = [
                  ["all", dict.home.filterAll],
                  ["curated", dict.home.filterCurated],
                  ...(verifiedMakerCount > 0
                    ? ([["verified", dict.home.filterVerified]] as [FilterMode, string][])
                    : []),
                  ["exits", dict.home.filterExits],
                  ["hire", locale === "zh" ? "可接单 / 联创" : "Hire / Collab"],
                  ...(forSaleCount > 0
                    ? ([["for_sale", locale === "zh" ? "项目待售" : "For Sale"]] as [FilterMode, string][])
                    : []),
                ];
                return makerPills.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={cn(
                    "whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all",
                    filter === key
                      ? "bg-zinc-950 text-white dark:bg-emerald-400 dark:text-zinc-950 dark:shadow-[0_0_16px_rgba(52,211,153,0.3)]"
                      : "border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-950 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-400 dark:hover:border-white/20 dark:hover:text-white"
                  )}
                >
                  {label}
                </button>
              ));
              })()}
            </div>
          )}

          <div className="flex shrink-0 items-center gap-2">
            <div className="relative flex-1 sm:w-64 sm:flex-none">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isZh ? "搜索产品、开发者或技术栈..." : dict.home.searchPlaceholder}
                className="h-9 w-full rounded-xl border border-zinc-200 bg-white pl-9 pr-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500/50 focus:outline-none dark:border-white/10 dark:bg-[#0C0C10] dark:text-zinc-100 dark:placeholder:text-zinc-500"
              />
            </div>

            {directoryMode === "projects" ? (
              <button
                type="button"
                onClick={() => window.dispatchEvent(new Event("ihcv:open-submit"))}
                className="inline-flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 font-mono text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-500/20 dark:text-emerald-300"
              >
                <span>{isZh ? "+ 提交项目" : "+ Submit"}</span>
              </button>
            ) : (
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortMode)}
                aria-label="Sort makers"
                className="h-9 shrink-0 rounded-xl border border-zinc-200 bg-white px-2.5 font-mono text-[11px] font-medium text-zinc-700 focus:outline-none dark:border-white/10 dark:bg-[#0C0C10] dark:text-zinc-300"
              >
                <option value="mrr">
                  {locale === "zh" ? "按 MRR 排序" : "Sort: MRR"}
                </option>
                <option value="commits">
                  {locale === "zh" ? "按 GitHub 提交" : "Sort: Commits"}
                </option>
                <option value="products">
                  {locale === "zh" ? "按产品数量" : "Sort: Products"}
                </option>
              </select>
            )}
          </div>
        </div>

        {directoryMode === "shippers" ? (
          <div className="mt-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/25 bg-amber-500/[0.06] px-4 py-3 text-xs">
              <div className="flex items-center gap-2 text-amber-800 dark:text-amber-200">
                <Flame className="h-4 w-4 shrink-0 text-amber-500" />
                <span>
                  {isZh
                    ? "每周五发布真实代码提交与 MRR 战报，连续交付点亮 🔥 Streak 勋章并获首页曝光。"
                    : "Ship every Friday with real commits & MRR deltas to earn a 🔥 Streak badge and featured visibility."}
                </span>
              </div>
              <Link
                href="/dashboard"
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl bg-amber-400 px-3 font-mono text-[11px] font-bold text-zinc-950 hover:bg-amber-300"
              >
                <span>{isZh ? "去交本周作业 →" : "Post Weekly Ship →"}</span>
              </Link>
            </div>

            {shipFeed.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {shipFeed.map((post) => (
                  <div
                    key={post.id}
                    className="flex flex-col justify-between rounded-3xl border border-zinc-200 bg-white p-5 dark:border-white/[0.08] dark:bg-[#0B0B0F]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          href={`/${post.username}`}
                          className="font-bold text-zinc-950 hover:text-emerald-600 dark:text-white dark:hover:text-emerald-300"
                        >
                          {post.name}{" "}
                          <span className="font-mono text-xs font-normal text-zinc-500">
                            @{post.username}
                          </span>
                        </Link>
                        <span className="rounded-full border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-700 dark:text-amber-300">
                          🔥 {post.streakWeeks}w
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2 font-mono text-[11px]">
                        <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-bold text-emerald-700 dark:text-emerald-300">
                          {formatMrr(post.mrrCurrent)}/mo
                          {post.mrrDelta > 0
                            ? ` (+$${post.mrrDelta.toLocaleString()})`
                            : ""}
                        </span>
                        <span className="text-zinc-500">
                          {post.commitsCount} commits · {post.weekLabel}
                        </span>
                      </div>
                      <p className="mt-3 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                        {post.highlight}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3 dark:border-white/[0.08]">
                      <Link
                        href={`/${post.username}`}
                        className="font-mono text-[11px] font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
                      >
                        {isZh ? "查看 CV →" : "View CV →"}
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleGiveKudos(post.id)}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[11px] font-bold transition-colors",
                          kudosVoted[post.id]
                            ? "border-amber-500/50 bg-amber-500/15 text-amber-600 dark:text-amber-300"
                            : "border-zinc-200 bg-zinc-50 text-zinc-600 hover:border-amber-500/40 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300"
                        )}
                      >
                        <span>🔥</span>
                        <span>{post.kudosCount || 0}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-3xl border border-dashed border-zinc-200 bg-white px-6 py-12 text-center dark:border-white/10 dark:bg-[#0B0B0F]">
                <p className="text-sm font-bold text-zinc-900 dark:text-white">
                  {isZh
                    ? "本周广场等你打响第一枪！"
                    : "Be the first maker on this week's Ship Feed!"}
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  {isZh
                    ? "去「工作台 → 周五战报」一键拉取 GitHub 提交并生成本周海报，自动登上首页连更榜。"
                    : "Open Studio → Friday Digest to pull real GitHub commits and publish your first weekly ship."}
                </p>
              </div>
            )}
          </div>
        ) : directoryMode === "projects" ? (
          <>
            {/* Native Above-the-Fold Sponsor Highlight Strip */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200/80 bg-zinc-50/80 px-4 py-2.5 dark:border-white/[0.08] dark:bg-white/[0.025]">
              {sponsorSlots.length > 0 ? (
                <a
                  href={sponsorSlots[0].url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-xs hover:opacity-90"
                >
                  <span className="shrink-0 rounded-md border border-amber-500/35 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">
                    {sponsorSlots[0].badgeText || "SPONSOR"}
                  </span>
                  <span className="truncate font-bold text-zinc-950 dark:text-white">
                    {sponsorSlots[0].productName}
                  </span>
                  <span className="hidden truncate text-zinc-500 sm:inline">
                    — {sponsorSlots[0].tagline}
                  </span>
                  <ExternalLink className="h-3 w-3 shrink-0 text-emerald-500" />
                </a>
              ) : (
                <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                  <span className="rounded-md border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">
                    FEATURED SLOT
                  </span>
                  <span>
                    {isZh
                      ? "首页第一排原生精选位 + 周刊顶部推荐（仅 $19/周）"
                      : "Prime above-the-fold slot + Weekly Newsletter feature ($19/wk)"}
                  </span>
                </div>
              )}
              <Link
                href="/sponsor"
                className="shrink-0 font-mono text-[11px] font-bold text-emerald-600 hover:underline dark:text-emerald-400"
              >
                {isZh ? "预订精选位 →" : "Book Slot →"}
              </Link>
            </div>

            {/* Profitable Projects Grid */}
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProjects
                .slice(0, visibleProjectsCount)
                .map(({ product, maker, storySlug, isFresh }) => {
                  const cardHref = storySlug
                    ? `/stories/${storySlug}`
                    : `/${maker.username}`;
                  return (
                <SpotlightCard
                  key={`${maker.username}-${product.id}`}
                  role="link"
                  tabIndex={0}
                  onClick={() => router.push(cardHref)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      router.push(cardHref);
                    }
                  }}
                  className="group flex h-full cursor-pointer flex-col justify-between p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <ProductIcon
                          icon={product.icon}
                          name={product.name}
                          url={product.url}
                          size="md"
                          className="border border-zinc-200/80 bg-zinc-50 dark:border-white/10 dark:bg-white/[0.05]"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h3 className="truncate text-sm font-bold text-zinc-950 transition-colors group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-300">
                              {product.name}
                            </h3>
                            {isFresh && (
                              <span className="shrink-0 rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-emerald-600 dark:text-emerald-300">
                                NEW
                              </span>
                            )}
                            {product.url && (
                              <a
                                href={product.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                aria-label={`Visit ${product.name}`}
                                className="text-zinc-400 hover:text-emerald-400"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={(e) =>
                                toggleSaveProject(`${maker.username}:${product.id}`, e)
                              }
                              aria-label={isZh ? "收藏项目" : "Bookmark project"}
                              title={isZh ? "收藏对比" : "Save project"}
                              className={cn(
                                "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors",
                                savedProjects.includes(`${maker.username}:${product.id}`)
                                  ? "text-amber-500"
                                  : "text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                              )}
                            >
                              <Bookmark
                                className={cn(
                                  "h-3.5 w-3.5",
                                  savedProjects.includes(`${maker.username}:${product.id}`) &&
                                    "fill-current"
                                )}
                              />
                            </button>
                          </div>
                          <div className="font-mono text-[11px] text-zinc-500">
                            {isZh ? `上线于 ${product.launchedYear}` : `Launched ${product.launchedYear}`}
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        {product.status === "acquired" ? (
                          <span className="rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-amber-600 dark:text-amber-300">
                            Exit {product.exitPrice || ""}
                          </span>
                        ) : product.mrr > 0 ? (
                          <div className="font-mono text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                            {formatMrr(product.mrr)}
                            <span className="text-[10px] font-normal text-zinc-500">
                              /mo
                            </span>
                          </div>
                        ) : (
                          <span className="rounded-full border border-cyan-500/35 bg-cyan-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-cyan-600 dark:text-cyan-300">
                            {isZh ? "热门新品" : "Trending"}
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {tText(product.tagline)}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {product.techStack.slice(0, 3).map((tech) => (
                        <span
                          key={tech}
                          className="rounded-md border border-zinc-200/80 bg-zinc-50 px-2 py-0.5 font-mono text-[10px] text-zinc-600 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-400"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3 dark:border-white/[0.07]">
                    <Link
                      href={`/${maker.username}`}
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-2 text-xs font-semibold text-zinc-700 hover:text-emerald-500 dark:text-zinc-300"
                    >
                      {maker.avatarUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={maker.avatarUrl}
                          alt={maker.name}
                          loading="lazy"
                          className="h-6 w-6 shrink-0 rounded-md object-cover ring-1 ring-black/10 dark:ring-white/15"
                        />
                      ) : (
                        <span
                          className={cn(
                            "flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-gradient-to-br text-[10px] font-bold text-white",
                            maker.avatarGradient
                          )}
                        >
                          {maker.avatarInitials}
                        </span>
                      )}
                      <span className="truncate max-w-[110px]">{maker.name}</span>
                    </Link>

                    {storySlug ? (
                      <Link
                        href={`/stories/${storySlug}`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-emerald-600 group-hover:underline dark:text-emerald-400"
                      >
                        <span>{isZh ? "看拆解" : "Story"}</span>
                        <ArrowUpRight className="h-3 w-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                      </Link>
                    ) : (
                      <Link
                        href={`/${maker.username}`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-500 group-hover:text-emerald-400"
                      >
                        <span>CV</span>
                        <ArrowUpRight className="h-3 w-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                      </Link>
                    )}
                  </div>
                </SpotlightCard>
                  );
                })}
            </div>

            {filteredProjects.length > visibleProjectsCount && (
              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setVisibleProjectsCount((c) => c + 12)}
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-5 text-xs font-semibold text-zinc-800 shadow-xs transition-colors hover:border-emerald-500/50 hover:text-emerald-600 dark:border-white/15 dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:border-emerald-400/50 dark:hover:text-emerald-300"
                >
                  <span>
                    {isZh
                      ? `加载更多（还有 ${filteredProjects.length - visibleProjectsCount} 个项目）`
                      : `Load more (${filteredProjects.length - visibleProjectsCount} remaining)`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleProjectsCount(filteredProjects.length)}
                  className="inline-flex h-10 items-center rounded-xl px-3 text-xs font-medium text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
                >
                  {isZh ? "全部展开" : "Show all"}
                </button>
              </div>
            )}

            {filteredProjects.length === 0 && (
              <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 bg-white py-12 text-center text-sm text-zinc-500 dark:border-white/15 dark:bg-[#0B0B0F]">
                {isZh ? "暂无匹配的独立项目。" : "No matching projects found."}{" "}
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setProjectFilter("all");
                  }}
                  className="font-semibold text-emerald-600 underline dark:text-emerald-400"
                >
                  {isZh ? "重置筛选" : "Reset filters"}
                </button>
              </div>
            )}
          </>
        ) : (
        <>
        {/* Peer MRR Tier Catch-up Filter Bar (同量级追赶榜) */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-200/80 bg-zinc-50/70 px-3.5 py-2.5 dark:border-white/[0.06] dark:bg-white/[0.02]">
          <span className="font-mono text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
            {isZh ? "🏁 同量级追赶榜" : "🏁 Peer MRR Tier"}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "all", zh: "全部量级", en: "All Tiers" },
                { id: "zero", zh: "$0 起步连更", en: "$0 Building" },
                { id: "sub1k", zh: "$1–$1k/月", en: "$1–$1k" },
                { id: "1k_10k", zh: "$1k–$10k/月", en: "$1k–$10k" },
                { id: "10k_plus", zh: "$10k+/月", en: "$10k+" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setPeerTier(t.id)}
                className={cn(
                  "rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold transition-colors",
                  peerTier === t.id
                    ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "border-zinc-200 bg-white text-zinc-600 hover:text-zinc-900 dark:border-white/10 dark:bg-black/30 dark:text-zinc-400 dark:hover:text-white"
                )}
              >
                {isZh ? t.zh : t.en}
              </button>
            ))}
          </div>
        </div>

        {/* Leaderboard Table View OR Bento Grid View */}
        {directoryMode === "leaderboard" || viewMode === "table" ? (
          <div className="mt-6 overflow-hidden rounded-3xl border border-zinc-200/90 bg-white shadow-xs dark:border-white/[0.08] dark:bg-[#0B0B0F]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-zinc-100 bg-zinc-50/80 font-mono text-[10px] uppercase tracking-wider text-zinc-500 dark:border-white/[0.06] dark:bg-white/[0.02]">
                  <tr>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">
                      {locale === "zh" ? "独立开发者" : "Maker"}
                    </th>
                    <th className="px-4 py-3">
                      {locale === "zh" ? "代表产品" : "Flagship Products"}
                    </th>
                    <th className="px-4 py-3 text-right">MRR</th>
                    <th className="hidden px-4 py-3 text-right sm:table-cell">
                      ARR
                    </th>
                    <th className="hidden px-4 py-3 text-right md:table-cell">
                      GitHub
                    </th>
                    <th className="px-4 py-3 text-right">
                      {locale === "zh" ? "故事 / CV" : "Story / CV"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-white/[0.05]">
                  {filteredMakers.map((maker, idx) => (
                    <tr
                      key={maker.username}
                      onClick={() => router.push(`/${maker.username}`)}
                      className="cursor-pointer transition-colors hover:bg-zinc-50 dark:hover:bg-white/[0.03]"
                    >
                      <td className="px-4 py-3.5 font-mono font-bold">
                        <span
                          className={cn(
                            idx === 0
                              ? "text-amber-400"
                              : idx === 1
                                ? "text-zinc-300"
                                : idx === 2
                                  ? "text-amber-600"
                                  : "text-zinc-400"
                          )}
                        >
                          {idx === 0
                            ? "🥇 #1"
                            : idx === 1
                              ? "🥈 #2"
                              : idx === 2
                                ? "🥉 #3"
                                : `#${idx + 1}`}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={cn(
                              "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-[11px] font-bold text-white",
                              maker.avatarGradient
                            )}
                          >
                            {maker.avatarInitials}
                          </span>
                          <div>
                            <div className="flex items-center gap-1 font-bold text-zinc-950 dark:text-white">
                              <span>{maker.name}</span>
                              {maker.revenueSource !== "public_reported" && (
                                <BadgeCheck className="h-3.5 w-3.5 text-emerald-400" />
                              )}
                            </div>
                            <div className="font-mono text-[11px] text-zinc-500">
                              /{maker.username}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap gap-1">
                          {maker.products.slice(0, 2).map((p) => (
                            <span
                              key={p.id}
                              className="inline-flex items-center gap-1 rounded-md border border-zinc-200/80 bg-zinc-50 px-2 py-0.5 text-[11px] text-zinc-700 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-300"
                            >
                              <ProductIcon icon={p.icon} name={p.name} url={p.url} size="xs" />
                              <span>{p.name}</span>
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {formatMrr(maker.totalMrr)}
                      </td>
                      <td className="hidden px-4 py-3.5 text-right font-mono text-zinc-500 sm:table-cell">
                        {formatMrr(maker.totalMrr * 12)}
                      </td>
                      <td className="hidden px-4 py-3.5 text-right font-mono text-zinc-500 md:table-cell">
                        {maker.githubStats.contributionsLastYear}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {maker.story && (
                            <Link
                              href={`/stories/${maker.story.slug}`}
                              onClick={(e) => e.stopPropagation()}
                              className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-600 hover:bg-emerald-500/20 dark:text-emerald-300"
                            >
                              {isZh ? "故事" : "Story"}
                            </Link>
                          )}
                          <ArrowUpRight className="h-4 w-4 text-zinc-400" />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredMakers.map((maker, index) => {
            const activeCount = maker.products.filter(
              (p) => p.status === "active"
            ).length;
            const exitCount = maker.products.filter(
              (p) => p.status === "acquired"
            ).length;

            return (
              <Link
                key={maker.username}
                href={`/${maker.username}`}
                className="group block h-full"
              >
                <SpotlightCard className="h-full p-5">
                  <div className="flex h-full flex-col justify-between">
                    <div>
                      {/* Card Header */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div
                            className={cn(
                              "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-sm font-bold text-white shadow-inner ring-1 ring-white/15",
                              maker.avatarGradient
                            )}
                          >
                            {maker.avatarInitials}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <h3 className="truncate text-sm font-bold text-zinc-950 transition-colors group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-300">
                                {maker.name}
                              </h3>
                              {maker.revenueSource !== "public_reported" ? (
                                <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-500 dark:text-emerald-400" />
                              ) : (
                                <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-500 dark:bg-white/[0.07] dark:text-zinc-400">
                                  #{index + 1}
                                </span>
                              )}
                            </div>
                            <p className="truncate font-mono text-xs text-zinc-500">
                              indiehackers.cv/{maker.username}
                            </p>
                          </div>
                        </div>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-emerald-500 dark:text-zinc-600 dark:group-hover:text-emerald-400" />
                      </div>

                      {/* Tagline */}
                      <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                        {tText(maker.tagline)}
                      </p>

                      {/* MRR + Sparkline Strip (or Shipped Portfolio when MRR is $0 & unverified) */}
                      <div className="mt-4 flex items-center justify-between rounded-2xl border border-zinc-200/80 bg-zinc-50/90 px-3.5 py-3 dark:border-white/[0.07] dark:bg-black/40">
                        {maker.totalMrr > 0 || maker.revenueSource !== "public_reported" ? (
                          <>
                            <div>
                              <div className="font-mono text-[10px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                                MRR
                              </div>
                              <div className="font-mono text-lg font-bold tabular-nums text-zinc-950 dark:text-white">
                                {formatMrr(maker.totalMrr)}
                                <span className="text-xs font-normal text-zinc-400 dark:text-zinc-500">
                                  {dict.profile.perMonth}
                                </span>
                              </div>
                            </div>
                            <MiniSparkline
                              data={maker.mrrHistory}
                              id={maker.username}
                            />
                          </>
                        ) : (
                          <>
                            <div>
                              <div className="font-mono text-[10px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                                {isZh ? "已上线作品" : "SHIPPED"}
                              </div>
                              <div className="font-mono text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                                {activeCount}
                                <span className="ml-1 text-xs font-normal text-zinc-400 dark:text-zinc-500">
                                  {isZh ? "款在线" : "live"}
                                </span>
                              </div>
                            </div>
                            <div className="text-right font-mono text-[11px] text-zinc-500">
                              <div className="font-semibold text-zinc-700 dark:text-zinc-300">
                                {maker.githubStats.contributionsLastYear.toLocaleString()}
                              </div>
                              <div className="text-[10px]">commits/yr</div>
                            </div>
                          </>
                        )}
                      </div>

                      {/* Top Products Pills */}
                      <div className="mt-3.5 flex flex-wrap gap-1.5">
                        {maker.products.slice(0, 3).map((p) => (
                          <span
                            key={p.id}
                            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200/80 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-700 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-300"
                          >
                            <ProductIcon icon={p.icon} name={p.name} url={p.url} size="xs" />
                            <span>{p.name}</span>
                          </span>
                        ))}
                        {maker.products.length > 3 && (
                          <span className="rounded-lg bg-zinc-100 px-2 py-0.5 font-mono text-[11px] text-zinc-500 dark:bg-white/[0.06] dark:text-zinc-400">
                            +{maker.products.length - 3}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Card Footer */}
                    <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3 font-mono text-[11px] text-zinc-500 dark:border-white/[0.07]">
                      <div className="flex items-center gap-3">
                        <span>{activeCount} active</span>
                        {exitCount > 0 && (
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            {exitCount} exit{exitCount > 1 ? "s" : ""}
                          </span>
                        )}
                      </div>
                      <div className="inline-flex items-center gap-1 text-zinc-500">
                        <GitCommitHorizontal className="h-3.5 w-3.5 text-emerald-500/70" />
                        {maker.githubStats.contributionsLastYear}
                      </div>
                    </div>
                  </div>
                </SpotlightCard>
              </Link>
            );
          })}
        </div>
        )}

        {filteredMakers.length === 0 && (
          <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 bg-white py-12 text-center text-sm text-zinc-500 dark:border-white/15 dark:bg-[#0B0B0F]">
            No matching makers found.{" "}
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setFilter("all");
              }}
              className="font-semibold text-emerald-600 underline dark:text-emerald-400"
            >
              Reset filters
            </button>
          </div>
        )}
        </>
        )}
      </section>

      {/* Featured Indie Hacker Stories & Playbooks */}
      {featuredStories.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-20 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="mb-2 inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-widest text-emerald-500">
                <BookOpen className="h-3.5 w-3.5" />
                <span>FOUNDER STORIES & PLAYBOOKS</span>
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-white">
                {dict.home.storiesSectionTitle}
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
                {dict.home.storiesSectionSubtitle}
              </p>
            </div>
            <Link
              href="/stories"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300"
            >
              <span>
                {isZh
                  ? `查看全部 ${stories.length} 篇深度故事`
                  : `Explore all ${stories.length} stories`}
              </span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-7 grid gap-4 md:grid-cols-2">
            {featuredStories.map(({ maker, story }) => (
              <Link
                key={story.slug}
                href={`/stories/${story.slug}`}
                className="group block h-full"
              >
                <SpotlightCard
                  spotlightColor="rgba(6, 182, 212, 0.14)"
                  className="h-full p-6"
                >
                  <div className="flex h-full flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-300">
                          {dict.stories.categories[story.category]}
                        </span>
                        <span className="font-mono text-xs text-zinc-500">
                          {story.readTimeMinutes} {dict.stories.readMin}
                        </span>
                      </div>
                      <h3 className="mt-3.5 text-lg font-bold leading-snug text-zinc-950 transition-colors group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-300">
                        {tText(story.headline)}
                      </h3>
                      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                        {tText(story.summary)}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-4 dark:border-white/[0.08]">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={cn(
                            "flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br text-[11px] font-bold text-white",
                            maker.avatarGradient
                          )}
                        >
                          {maker.avatarInitials}
                        </div>
                        <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                          {maker.name}
                        </span>
                        <span className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          {formatMrr(maker.totalMrr)}/mo
                        </span>
                      </div>
                      <ArrowUpRight className="h-4 w-4 text-zinc-500 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-emerald-400" />
                    </div>
                  </div>
                </SpotlightCard>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Weekly Case Study Newsletter Capture (Owned Traffic Engine) */}
      <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
        <NewsletterCard source="homepage" />
      </section>

      {/* Featured Indie Sponsor Showcase (B2Indie Monetization Slot) */}
      <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
        <div className="rounded-3xl border border-zinc-200/90 bg-white/80 p-6 dark:border-white/[0.08] dark:bg-[#0B0B0F]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400">
                {locale === "zh"
                  ? "FEATURED INDIE SLOTS · 独立产品精选位"
                  : "FEATURED INDIE SLOTS · COMMUNITY SPONSORS"}
              </span>
              <h3 className="mt-1 text-base font-bold text-zinc-950 dark:text-white">
                {locale === "zh"
                  ? "把你的独立 SaaS 展示给全球 Builder 与早期付费用户"
                  : "Put your indie SaaS in front of builders, buyers & early adopters"}
              </h3>
            </div>
            <Link
              href="/sponsor"
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-1.5 font-mono text-xs font-bold text-amber-700 transition-colors hover:bg-amber-500/20 dark:text-amber-300"
            >
              <span>
                {locale === "zh"
                  ? "自助预订推广位 · $19/周"
                  : "Book a Slot · $19/wk"}
              </span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {sponsorSlots.map((slot) => (
              <a
                key={slot.id}
                href={slot.url}
                target="_blank"
                rel="noopener"
                onClick={() => {
                  fetch("/api/sponsors", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ slotId: slot.id }),
                  }).catch(() => {});
                }}
                className="group flex items-center justify-between gap-4 rounded-2xl border border-amber-500/35 bg-amber-500/[0.05] p-4 transition-all hover:border-amber-400"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-lg">
                    {slot.icon}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-bold text-zinc-950 dark:text-white">
                        {slot.productName}
                      </span>
                      <span className="shrink-0 rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">
                        {slot.badgeText}
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-xs text-zinc-600 dark:text-zinc-400">
                      {slot.tagline}
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-amber-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            ))}

            <Link
              href="/launch"
              className="group flex items-center justify-between gap-4 rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-4 transition-all hover:border-emerald-500/40 dark:border-white/[0.07] dark:bg-white/[0.025] dark:hover:border-emerald-500/35"
            >
              <div className="flex items-center gap-3.5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-lg">
                  🚀
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-zinc-950 dark:text-white">
                      {locale === "zh"
                        ? "Launch Kit · 60+ 高权重发布目录 + AI 首发文案"
                        : "Launch Kit · 60+ High-DR Directories & 6-Platform Copy"}
                    </span>
                    <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                      NEW
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">
                    {locale === "zh"
                      ? "免费进度表追踪海外/AI/中文 60+ 渠道 + 1270×760 Product Hunt 海报，支持 $39 一键代提交"
                      : "Free 60+ directory tracker + 1270×760 PH gallery poster + optional $39 Done-For-You submission."}
                  </p>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-emerald-400" />
            </Link>

            {sponsorSlots.length < 2 && (
              <Link
                href="/sponsor"
                className="group flex items-center justify-between gap-4 rounded-2xl border border-dashed border-amber-500/35 bg-amber-500/[0.04] p-4 transition-all hover:border-amber-400/60 hover:bg-amber-500/[0.08]"
              >
                <div className="flex items-center gap-3.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-lg">
                    📣
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-zinc-950 dark:text-white">
                        {locale === "zh"
                          ? "虚位以待 · $19/周 自助上架你的新品或待售项目"
                          : "Open Sponsor Slot · $19/wk Self-Serve Launch Spotlight"}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">
                      {locale === "zh"
                        ? "付款后自动上架首页黄金位 + 永久 DoFollow SEO 外链，支持 Stripe 实时结算。"
                        : "Auto-published on homepage + permanent DoFollow SEO backlink right after Stripe checkout."}
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-amber-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Maker Voices / Early Adopter Social Proof */}
      <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
        <div className="grid gap-4 md:grid-cols-3">
          {(isZh
            ? [
                {
                  quote:
                    "以前找副业方向总是在猜，现在直接按 $1k-$5k MRR 筛出真实赚钱的微 SaaS，顺着创始人冷启动拆解照抄打法，少走了至少半年弯路。",
                  author: "Kevin L.",
                  role: "独立开发者 · AI 工具 $2.4k MRR",
                  initials: "KL",
                  gradient: "from-emerald-500 to-teal-600",
                },
                {
                  quote:
                    "挂上只读 Stripe 核验徽章后，发在 X 简介里的履历链接转化明显高了一截——买家和外包客户一眼就能看到真实交付记录，不再需要反复自证。",
                  author: "Linnea C.",
                  role: "Micro-SaaS 创始人 · 2 次成功 Exit",
                  initials: "LC",
                  gradient: "from-cyan-500 to-blue-600",
                },
                {
                  quote:
                    "最爱周五自动战报机：自动拉取一周 GitHub 提交和 MRR 变化，10 秒出 16:9 和 3:4 海报加 X/即刻/V2EX 文案，Build in Public 终于能坚持下来了。",
                  author: "Jason W.",
                  role: "全栈出海 Builder · Next.js + Supabase",
                  initials: "JW",
                  gradient: "from-amber-500 to-orange-600",
                },
              ]
            : [
                {
                  quote:
                    "Filtering real projects in the $1k-$5k MRR band and reading exact first-dollar teardowns saved me months of building things nobody pays for.",
                  author: "Kevin L.",
                  role: "Solo Maker · $2.4k MRR AI Utility",
                  initials: "KL",
                  gradient: "from-emerald-500 to-teal-600",
                },
                {
                  quote:
                    "Linking my Stripe-verified indiehackers.cv handle in my X bio instantly elevated inbound acquisition and consulting leads — proof beats claims every time.",
                  author: "Linnea C.",
                  role: "Micro-SaaS Founder · 2x Exited",
                  initials: "LC",
                  gradient: "from-cyan-500 to-blue-600",
                },
                {
                  quote:
                    "The Friday Auto-Digest pulls my weekly GitHub commits + MRR delta into crisp posters and native posts in 10 seconds. Consistency finally feels effortless.",
                  author: "Jason W.",
                  role: "Full-Stack Builder · Next.js + Supabase",
                  initials: "JW",
                  gradient: "from-amber-500 to-orange-600",
                },
              ]
          ).map((item) => (
            <div
              key={item.author}
              className="flex flex-col justify-between rounded-3xl border border-zinc-200/90 bg-white/90 p-5 dark:border-white/[0.08] dark:bg-[#0B0B0F]"
            >
              <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                “{item.quote}”
              </p>
              <div className="mt-4 flex items-center gap-2.5 border-t border-zinc-100 pt-3.5 dark:border-white/[0.06]">
                <span
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br font-mono text-[11px] font-bold text-white",
                    item.gradient
                  )}
                >
                  {item.initials}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-zinc-950 dark:text-white">
                    {item.author}
                  </div>
                  <div className="truncate font-mono text-[10px] text-zinc-500">
                    {item.role}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Homepage FAQ Accordion & Trust Strip */}
      <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
        <div className="rounded-3xl border border-zinc-200/90 bg-white/90 p-6 sm:p-8 dark:border-white/[0.08] dark:bg-[#0B0B0F]">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
                <HelpCircle className="h-3.5 w-3.5" />
                <span>{isZh ? "常见问题 · FAQ" : "FREQUENTLY ASKED QUESTIONS"}</span>
              </div>
              <h2 className="mt-1.5 text-xl font-bold tracking-tight text-zinc-950 sm:text-2xl dark:text-white">
                {isZh
                  ? "关于数据真实性、免费体验与 Pro 权益"
                  : "Revenue Verification, Free Tier & Pro Guarantee"}
              </h2>
            </div>
            <div className="inline-flex flex-wrap items-center gap-2 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 font-mono text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                {isZh ? "Stripe 实时加密结算" : "Stripe Live Checkout"}
              </span>
              <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 font-mono dark:border-white/10 dark:bg-white/[0.04]">
                {isZh ? "7 天无理由退款" : "7-Day Refund"}
              </span>
            </div>
          </div>

          <div className="mt-6 grid gap-3 md:grid-cols-2">
            {(isZh
              ? [
                  {
                    q: "MRR 收入验证安全吗？你们会保存我的 Stripe 密钥吗？",
                    a: "绝对安全。我们仅要求使用只读（Restricted Read-Only）API Key，服务端只拉取汇总月经常性收入（MRR）并立即丢弃密钥，绝不存储密钥明文，也无法操作你的任何资金或客户数据。",
                  },
                  {
                    q: "我现在收入还是 $0，适合用 indiehackers.cv 吗？",
                    a: "非常适合！你可以先免费浏览全球赚钱项目库与公开样篇拆解寻找方向，同时免费认领 indiehackers.cv/你的名字 主页，用 GitHub 提交热力图与免费 1 次周五战报先开始 Build in Public。",
                  },
                  {
                    q: "升级 Pro 解锁了什么？支持随时取消或退款吗？",
                    a: "Pro（$5/月、$29/年或 $39 早鸟终身买断）一次解锁全部 24+ 篇创始人深度冷启动拆解、Lv.3–6 实战模板、无限次独立开发 Agent + 实时联网 Research、AI 周五战报与自定义域名。Stripe 随时一键取消，7 天内不满意发邮件全额退款。",
                  },
                  {
                    q: "怎么把我的独立产品和故事投稿上榜？",
                    a: "点击顶部「投稿上榜」或在 Dashboard 认领主页后提交产品链接与冷启动笔记，审核通过后会同步进入首页赚钱项目库与创始人故事专栏，为你带来持续的开发者自然流量与 DoFollow 外链。",
                  },
                ]
              : [
                  {
                    q: "Is Stripe / Creem MRR verification safe? Do you store my keys?",
                    a: "100% safe. We only accept read-only restricted API keys, calculate your verified MRR snapshot in memory, and immediately discard the key. We never store raw keys or access payouts/customer PII.",
                  },
                  {
                    q: "I am still at $0 MRR — is indiehackers.cv useful for me?",
                    a: "Yes! Browse the profitable projects database & free sample teardowns for validated ideas, claim your free indiehackers.cv/handle CV with GitHub proof-of-work, and try your first Friday Build-in-Public digest free.",
                  },
                  {
                    q: "What does Pro unlock, and can I cancel or get a refund?",
                    a: "Pro ($5/mo, $39/yr, or $39 Early Bird Lifetime) unlocks all 24+ full founder playbooks, unlimited Indie Agent & AI Friday Digests, custom domain, and white-label CVs. Cancel anytime in Stripe Billing Portal, backed by our 7-day refund guarantee.",
                  },
                  {
                    q: "How do I get my indie product featured in the directory & stories?",
                    a: "Submit via the Submit page or claim your Maker CV in Studio. Once reviewed by our editors, your project appears in the Profitable Projects DB and Story Library with a DoFollow backlink.",
                  },
                ]
            ).map((item) => (
              <details
                key={item.q}
                className="group rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-4 transition-colors open:border-emerald-500/35 open:bg-white dark:border-white/[0.08] dark:bg-white/[0.02] dark:open:border-emerald-500/30 dark:open:bg-white/[0.04]"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-zinc-900 dark:text-zinc-100 [&::-webkit-details-marker]:hidden">
                  <span>{item.q}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 group-open:rotate-180 group-open:text-emerald-500" />
                </summary>
                <p className="mt-2.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-6xl px-4 pt-20 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-emerald-500/25 bg-gradient-to-br from-[#0D1412] via-[#0A0A0E] to-[#0B1016] p-8 sm:p-12">
          <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-emerald-500/15 blur-3xl" />
          <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <div className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-widest text-emerald-400">
                <TrendingUp className="h-3.5 w-3.5" />
                <span>Build in Public Engine</span>
              </div>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {dict.home.howItWorksTitle}
              </h2>
            </div>
            <Link
              href="/dashboard"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-emerald-400 px-5 text-sm font-bold text-zinc-950 shadow-[0_0_25px_rgba(52,211,153,0.3)] transition-colors hover:bg-emerald-300"
            >
              <span>{dict.hero.claimBtn}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="relative mt-8 grid gap-5 md:grid-cols-3">
            {[
              { title: dict.home.step1Title, desc: dict.home.step1Desc },
              { title: dict.home.step2Title, desc: dict.home.step2Desc },
              { title: dict.home.step3Title, desc: dict.home.step3Desc },
            ].map((step) => (
              <div
                key={step.title}
                className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-sm"
              >
                <h3 className="text-base font-semibold text-white">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
