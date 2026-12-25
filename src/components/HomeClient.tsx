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
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  ExternalLink,
  Flame,
  GitCommitHorizontal,
  HelpCircle,
  Layers,
  Search,
  ShieldCheck,
  Sparkles,
  Terminal,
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

type DirectoryMode = "projects" | "leaderboard" | "makers";
type ProjectMrrFilter = "all" | "verified" | "under_2k" | "1k_5k" | "5k_20k" | "20k_plus" | "exits" | "ai" | "saved";
type AcquisitionChannel = "all" | "seo" | "x_social" | "ph_community" | "ecosystem" | "aso";
type FilterMode = "all" | "verified" | "curated" | "exits" | "hire";

const CHANNEL_LABELS: Record<Exclude<AcquisitionChannel, "all">, { zh: string; en: string }> = {
  seo: { zh: "SEO 自然流量", en: "SEO / Organic" },
  x_social: { zh: "X / 社媒", en: "X / Social" },
  ph_community: { zh: "PH / 社区", en: "PH / HN / Reddit" },
  ecosystem: { zh: "生态插件", en: "Ecosystem" },
  aso: { zh: "App Store ASO", en: "App Store ASO" },
};

function inferAcquisitionChannels(
  product: MakerProduct,
  story?: MakerProfile["story"]
): Exclude<AcquisitionChannel, "all">[] {
  const haystack = [
    product.name,
    product.tagline.en,
    product.tagline.zh,
    product.techStack.join(" "),
    product.url || "",
    story?.category || "",
    story?.howFirstDollar?.en || "",
    story?.howFirstDollar?.zh || "",
    ...(story?.growthPlaybook?.map((g) => `${g.en} ${g.zh}`) || []),
  ]
    .join(" ")
    .toLowerCase();

  const out: Exclude<AcquisitionChannel, "all">[] = [];
  if (
    story?.category === "seo_growth" ||
    /(seo|google|organic|programmatic|search traffic|keyword|自然流量|搜索引擎|长尾词)/i.test(haystack)
  ) {
    out.push("seo");
  }
  if (
    /(twitter|x\.com|build in public|tweet|viral|tiktok|youtube|小红书|推特|社媒|短视频)/i.test(haystack)
  ) {
    out.push("x_social");
  }
  if (
    /(product hunt|hacker news|show hn|reddit|indie hackers|v2ex|社区|论坛)/i.test(haystack)
  ) {
    out.push("ph_community");
  }
  if (
    /(notion|shopify|chrome|figma|wordpress|slack|intercom|zendesk|vscode|plugin|extension|生态|插件)/i.test(haystack)
  ) {
    out.push("ecosystem");
  }
  if (
    /(apps\.apple\.com|app store|swiftui|\bios\b|\baso\b|macos)/i.test(haystack)
  ) {
    out.push("aso");
  }
  return out;
}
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
  const [roastUrlInput, setRoastUrlInput] = useState("");
  const [heroActionMode, setHeroActionMode] = useState<"roast" | "claim">("roast");
  const [heroCardMode, setHeroCardMode] = useState<"roast" | "revenue">("roast");
  const [copiedSkillCmd, setCopiedSkillCmd] = useState(false);
  const [peerTier, setPeerTier] = useState<"all" | "zero" | "sub1k" | "1k_10k" | "10k_plus">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [directoryMode, setDirectoryMode] = useState<DirectoryMode>("projects");
  const [projectFilter, setProjectFilter] = useState<ProjectMrrFilter>("all");
  const [channelFilter, setChannelFilter] = useState<AcquisitionChannel>("all");
  const [visibleProjectsCount, setVisibleProjectsCount] = useState(12);
  const [filter, setFilter] = useState<FilterMode>("all");
  const [sortBy, setSortBy] = useState<SortMode>("mrr");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [savedProjects, setSavedProjects] = useState<string[]>([]);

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

  const handleRoastSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = roastUrlInput.trim();
    if (!raw) {
      router.push("/launch?tab=roast");
      return;
    }
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    router.push(`/launch?tab=roast&url=${encodeURIComponent(normalized)}`);
  };

  const jumpToBeginnerProjects = () => {
    setDirectoryMode("projects");
    setProjectFilter("under_2k");
    setChannelFilter("all");
    document.getElementById("directory")?.scrollIntoView({ behavior: "smooth" });
  };

  const totalMrr = useMemo(
    () => makers.reduce((acc, m) => acc + m.totalMrr, 0),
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
    type ProjectRow = {
      product: MakerProduct;
      maker: MakerProfile;
      storySlug?: string;
      firstDollar?: { en: string; zh: string };
      channels: Exclude<AcquisitionChannel, "all">[];
      isFresh?: boolean;
    };
    const freshDaily: ProjectRow[] = [];
    const rest: ProjectRow[] = [];

    const pushFromMaker = (
      m: MakerProfile,
      storyObj?: MakerProfile["story"],
      storySlug?: string,
      isFresh = false
    ) => {
      const effectiveStory = storyObj || m.story;
      const nonGraveyardCount = m.products.filter((x) => x.status !== "graveyard").length;
      for (const p of m.products) {
        if (p.status === "graveyard") continue;
        const key = `${m.username.toLowerCase()}::${p.name.toLowerCase()}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const storyMatchesProduct =
          Boolean(effectiveStory?.howFirstDollar) &&
          (nonGraveyardCount === 1 ||
            effectiveStory!.howFirstDollar.en
              .toLowerCase()
              .includes(p.name.toLowerCase()) ||
            effectiveStory!.howFirstDollar.zh
              .toLowerCase()
              .includes(p.name.toLowerCase()));
        const item: ProjectRow = {
          product: p,
          maker: m,
          storySlug: storySlug || effectiveStory?.slug,
          firstDollar:
            p.firstDollar || (storyMatchesProduct ? effectiveStory?.howFirstDollar : undefined),
          channels: inferAcquisitionChannels(p, effectiveStory),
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
      pushFromMaker(entry.maker, entry.story, entry.story.slug, entry.source === "supabase");
    }
    for (const m of makers) {
      pushFromMaker(m, m.story, m.story?.slug, false);
    }

    return [...freshDaily, ...rest.sort((a, b) => b.product.mrr - a.product.mrr)];
  }, [makers, stories]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allProjects.filter(({ product, maker, channels }) => {
      if (channelFilter !== "all" && !channels.includes(channelFilter)) {
        return false;
      }
      if (projectFilter === "under_2k" && product.mrr > 2000) {
        return false;
      }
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
  }, [allProjects, projectFilter, channelFilter, searchQuery, savedProjects]);

  const featuredStories = useMemo(() => stories.slice(0, 4), [stories]);

  return (
    <div className="pb-24">
      {/* Hero with Live Interactive Bento Preview */}
      <section className="relative overflow-hidden border-b border-zinc-200/80 bg-white dark:border-white/[0.08] dark:bg-[#050507]">
        {/* Architectural grid + ambient emerald/cyan glows */}
        <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-70" />
        <div className="animate-pulse-slow pointer-events-none absolute -top-24 left-1/2 h-[420px] w-[760px] -translate-x-1/2 rounded-full bg-emerald-500/12 blur-[120px]" />
        <div className="pointer-events-none absolute right-0 top-1/3 h-[280px] w-[380px] rounded-full bg-cyan-500/10 blur-[110px]" />

        <div className="relative mx-auto max-w-6xl px-4 pb-12 pt-7 sm:px-6 sm:pb-16 sm:pt-12 lg:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left: Pitch & Dual-Mode Interactive Command Bar */}
            <div className="min-w-0 lg:col-span-7">
              <a
                href="#directory"
                className="group inline-flex max-w-full items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-700 transition-colors hover:border-emerald-500/50 hover:bg-emerald-500/15 sm:px-3.5 sm:text-xs dark:text-emerald-300"
              >
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                </span>
                <span className="truncate">
                  {isZh
                    ? `实时追踪 ${allProjects.length} 个盈利独立产品 · ${formatMrr(totalMrr)}+ 累计月收`
                    : `Tracking ${allProjects.length} profitable indie apps · ${formatMrr(totalMrr)}+ MRR`}
                </span>
                <ArrowRight className="h-3 w-3 shrink-0 transition-transform group-hover:translate-x-0.5" />
              </a>

              <h1 className="mt-4 text-[32px] font-extrabold leading-[1.15] tracking-tight text-zinc-950 sm:mt-5 sm:text-5xl lg:text-[54px] lg:leading-[1.08] dark:text-white">
                {dict.hero.titleLine1}
                <br />
                <span className="bg-gradient-to-r from-emerald-600 via-teal-500 to-cyan-500 bg-clip-text text-transparent dark:from-emerald-300 dark:via-teal-300 dark:to-cyan-300">
                  {dict.hero.titleLine2}
                </span>
              </h1>

              <p className="mt-3.5 max-w-xl text-sm leading-relaxed text-zinc-600 sm:mt-4 sm:text-base lg:text-[17px] dark:text-zinc-400">
                {dict.hero.subtitle}
              </p>

              {/* Dual-Mode Interactive Command Box (5s Page Roast | Claim CV Link) */}
              <div className="glow-emerald mt-6 max-w-xl overflow-hidden rounded-2xl border border-zinc-200/90 bg-white/95 shadow-lg shadow-emerald-500/[0.04] backdrop-blur-xl sm:mt-7 dark:border-white/15 dark:bg-[#0C0C10]/95">
                <div className="flex items-center gap-1 border-b border-zinc-200/80 bg-zinc-50/80 p-1.5 dark:border-white/[0.08] dark:bg-white/[0.02]">
                  <button
                    type="button"
                    onClick={() => {
                      setHeroActionMode("roast");
                      setHeroCardMode("roast");
                    }}
                    className={cn(
                      "inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors sm:flex-none sm:px-3",
                      heroActionMode === "roast"
                        ? "bg-white text-zinc-950 shadow-sm dark:bg-emerald-500/20 dark:text-emerald-200"
                        : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                    )}
                  >
                    <Flame className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                    <span className="sm:hidden">{isZh ? "5 秒诊断" : "5s Audit"}</span>
                    <span className="hidden sm:inline">{isZh ? "5 秒落地页诊断" : "5s Page Audit"}</span>
                    <span className="shrink-0 whitespace-nowrap rounded-full bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold leading-none text-emerald-700 dark:text-emerald-300">
                      {isZh ? "免登录" : "Free"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setHeroActionMode("claim");
                      setHeroCardMode("revenue");
                    }}
                    className={cn(
                      "inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors sm:flex-none sm:px-3",
                      heroActionMode === "claim"
                        ? "bg-white text-zinc-950 shadow-sm dark:bg-emerald-500/20 dark:text-emerald-200"
                        : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                    )}
                  >
                    <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-cyan-600 dark:text-cyan-400" />
                    <span>{isZh ? "抢注 CV 短链" : "Claim CV Link"}</span>
                  </button>
                </div>

                {heroActionMode === "roast" ? (
                  <form
                    onSubmit={handleRoastSubmit}
                    className="flex flex-col gap-2 p-2 sm:flex-row sm:items-center"
                  >
                    <div className="flex flex-1 items-center px-2.5 py-2">
                      <span className="select-none font-mono text-xs font-medium text-zinc-400 sm:text-sm dark:text-zinc-500">
                        https://
                      </span>
                      <input
                        type="text"
                        value={roastUrlInput}
                        onChange={(e) => setRoastUrlInput(e.target.value)}
                        placeholder={isZh ? "粘贴产品网址，查为什么没人付费" : "yourproduct.com — find conversion leaks"}
                        aria-label="Product URL"
                        className="ml-1 w-full bg-transparent font-mono text-base font-medium text-zinc-900 placeholder:font-sans placeholder:text-xs placeholder:text-zinc-400 focus:outline-none sm:text-sm dark:text-emerald-200 dark:placeholder:text-zinc-500"
                      />
                    </div>
                    <button
                      type="submit"
                      className="group inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-zinc-950 px-5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-zinc-800 active:scale-[0.98] dark:bg-emerald-400 dark:text-zinc-950 dark:shadow-[0_0_25px_rgba(52,211,153,0.3)] dark:hover:bg-emerald-300"
                    >
                      <span>{isZh ? "免费转化诊断" : "Audit My Page"}</span>
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  </form>
                ) : (
                  <form
                    onSubmit={handleClaimSubmit}
                    className="flex flex-col gap-2 p-2 sm:flex-row sm:items-center"
                  >
                    <div className="flex flex-1 items-center px-2.5 py-2">
                      <span className="select-none font-mono text-sm font-medium text-zinc-400 dark:text-zinc-500">
                        indiehackers.cv/
                      </span>
                      <input
                        type="text"
                        value={claimInput}
                        onChange={(e) => setClaimInput(e.target.value)}
                        placeholder={dict.hero.inputPlaceholder}
                        aria-label="Username"
                        className="w-full bg-transparent font-mono text-base font-bold text-emerald-700 placeholder:text-zinc-400 focus:outline-none sm:text-sm dark:text-emerald-300 dark:placeholder:text-zinc-600"
                      />
                    </div>
                    <button
                      type="submit"
                      className="group inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-zinc-950 px-5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-zinc-800 active:scale-[0.98] dark:bg-emerald-400 dark:text-zinc-950 dark:shadow-[0_0_25px_rgba(52,211,153,0.3)] dark:hover:bg-emerald-300"
                    >
                      <span>{dict.hero.claimBtn}</span>
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  </form>
                )}
              </div>

              {heroActionMode === "claim" && sanitizedClaim ? (
                <div className="mt-2.5 font-mono text-xs">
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
                <div className="mt-3.5 flex flex-wrap items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={jumpToBeginnerProjects}
                    className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 font-medium text-zinc-700 transition-colors hover:border-emerald-500/40 hover:bg-emerald-500/5 hover:text-emerald-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:border-emerald-500/40 dark:hover:text-emerald-300"
                  >
                    <Sparkles className="h-3 w-3 text-emerald-500" />
                    <span>{isZh ? "抄 <$2k 新手项目" : "<$2k Starter Cases"}</span>
                  </button>
                  <Link
                    href="/launch?tab=copy"
                    className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 font-medium text-zinc-700 transition-colors hover:border-emerald-500/40 hover:bg-emerald-500/5 hover:text-emerald-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:border-emerald-500/40 dark:hover:text-emerald-300"
                  >
                    <TrendingUp className="h-3 w-3 text-cyan-500" />
                    <span>{isZh ? "6 平台首发文案" : "6-Platform Copy"}</span>
                  </Link>
                  <Link
                    href="/launch?tab=roadmap"
                    className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 font-medium text-zinc-700 transition-colors hover:border-emerald-500/40 hover:bg-emerald-500/5 hover:text-emerald-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:border-emerald-500/40 dark:hover:text-emerald-300"
                  >
                    <BookOpen className="h-3 w-3 text-emerald-500" />
                    <span>{isZh ? "24 节出海路线图" : "24-Lesson Roadmap"}</span>
                  </Link>
                </div>
              )}

              {/* 1-Line Agent Skill Install Strip ($0 -> $1 in Claude Code / Cursor) */}
              <div className="mt-4 flex w-full max-w-xl items-center justify-between gap-2 overflow-hidden rounded-xl border border-zinc-200/80 bg-zinc-50/80 px-3 py-2 dark:border-white/10 dark:bg-white/[0.03]">
                <div className="flex min-w-0 flex-1 items-center gap-2 font-mono text-[11px] sm:text-xs">
                  <Terminal className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <code className="min-w-0 truncate text-zinc-700 dark:text-zinc-300">
                    npx skills add Talljack/skills --skill indie-first-dollar
                  </code>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(
                        "npx skills add Talljack/skills --skill indie-first-dollar"
                      );
                      setCopiedSkillCmd(true);
                      setTimeout(() => setCopiedSkillCmd(false), 1800);
                    }}
                    aria-label={isZh ? "复制 Skill 安装命令" : "Copy Skill install command"}
                    title={
                      copiedSkillCmd
                        ? isZh
                          ? "已复制"
                          : "Copied"
                        : isZh
                          ? "复制 Skill 安装命令"
                          : "Copy Skill install command"
                    }
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:border-emerald-500/50 hover:text-emerald-700 dark:border-white/10 dark:bg-black/40 dark:text-zinc-300 dark:hover:text-emerald-300"
                  >
                    {copiedSkillCmd ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <a
                    href="/skill.md"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Open SKILL.md"
                    className="inline-flex h-7 items-center gap-0.5 rounded-lg px-1.5 font-mono text-[10px] font-semibold text-zinc-500 transition-colors hover:text-emerald-700 dark:text-zinc-400 dark:hover:text-emerald-300"
                  >
                    <span>SKILL</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                </div>
              </div>

              {/* Metrics Strip */}
              <div className="mt-6 grid max-w-lg grid-cols-3 gap-4 border-t border-zinc-200 pt-5 sm:mt-8 sm:gap-6 sm:pt-6 dark:border-white/[0.08]">
                <div>
                  <div className="font-mono text-xl font-bold text-zinc-950 sm:text-2xl dark:text-white">
                    {makers.length}
                  </div>
                  <div className="mt-0.5 text-[11px] text-zinc-500">
                    {dict.hero.statsMakers}
                  </div>
                </div>
                <div>
                  <div className="font-mono text-xl font-bold text-emerald-600 sm:text-2xl dark:text-emerald-400">
                    {formatMrr(totalMrr)}
                  </div>
                  <div className="mt-0.5 text-[11px] text-zinc-500">
                    {dict.hero.statsMrr}
                  </div>
                </div>
                <div>
                  <div className="font-mono text-xl font-bold text-zinc-950 sm:text-2xl dark:text-white">
                    {allProjects.length}
                  </div>
                  <div className="mt-0.5 text-[11px] text-zinc-500">
                    {dict.hero.statsProducts}
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Live Interactive Bento Preview Card */}
            <div className="min-w-0 lg:col-span-5">
              <div className="animate-float-subtle relative">
                <div className="pointer-events-none absolute -inset-3 rounded-[32px] bg-gradient-to-tr from-emerald-500/15 via-transparent to-cyan-500/15 blur-xl dark:from-emerald-500/20 dark:to-cyan-500/20" />
                <div className="relative rounded-3xl border border-zinc-200/90 bg-white/95 p-5 shadow-xl shadow-zinc-950/[0.06] backdrop-blur-xl dark:border-white/15 dark:bg-[#0C0C11]/95 dark:shadow-2xl dark:shadow-black/80">
                  {/* Browser / terminal chrome */}
                  <div className="mb-4 flex items-center justify-between border-b border-zinc-200/80 pb-3 dark:border-white/[0.08]">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                      <span className="h-2.5 w-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                      <span className="h-2.5 w-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                    </div>
                    <div className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 font-mono text-[11px] text-zinc-700 dark:border-white/10 dark:bg-black/50 dark:text-zinc-300">
                      {heroCardMode === "roast" ? (
                        <>
                          indiehackers.cv/
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">launch</span>
                        </>
                      ) : (
                        <>
                          indiehackers.cv/
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">{previewHandle}</span>
                        </>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                      {isZh ? "预览" : "Demo"}
                    </span>
                  </div>

                  {/* Dual-Mode Toggle: 5s Page Audit Preview vs Verified CV */}
                  <div className="mb-3.5 flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-medium text-zinc-500">
                      {isZh ? "交互效果预览" : "Interactive Preview"}
                    </span>
                    <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-100/90 p-0.5 font-mono text-[10px] dark:border-white/10 dark:bg-black/50">
                      <button
                        type="button"
                        onClick={() => {
                          setHeroCardMode("roast");
                          setHeroActionMode("roast");
                        }}
                        className={cn(
                          "rounded-md px-2 py-0.5 font-semibold transition-colors",
                          heroCardMode === "roast"
                            ? "bg-white text-emerald-700 shadow-2xs dark:bg-emerald-500/25 dark:text-emerald-300"
                            : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                        )}
                      >
                        {isZh ? "5 秒诊断" : "5s Audit"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setHeroCardMode("revenue");
                          setHeroActionMode("claim");
                        }}
                        className={cn(
                          "rounded-md px-2 py-0.5 font-semibold transition-colors",
                          heroCardMode === "revenue"
                            ? "bg-white text-cyan-700 shadow-2xs dark:bg-cyan-500/25 dark:text-cyan-300"
                            : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                        )}
                      >
                        {isZh ? "验真 CV" : "Verified CV"}
                      </button>
                    </div>
                  </div>

                  {heroCardMode === "roast" ? (
                    <div className="space-y-3">
                      {/* Score & Diagnosis Header */}
                      <div className="flex items-center justify-between rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-3.5 dark:border-white/[0.08] dark:bg-white/[0.03]">
                        <div>
                          <div className="font-mono text-[10px] font-medium text-zinc-500">
                            {isZh ? "5 秒首屏清晰度评分" : "5-Second Clarity Score"}
                          </div>
                          <div className="mt-1 flex items-baseline gap-2">
                            <span className="font-mono text-2xl font-bold text-amber-600 dark:text-amber-400">
                              58
                            </span>
                            <span className="font-mono text-xs text-zinc-400 dark:text-zinc-500">→</span>
                            <span className="font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                              89
                            </span>
                            <span className="font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300/90">
                              {isZh ? "改完 Hero 后" : "after rewrite"}
                            </span>
                          </div>
                        </div>
                        <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                          DeepSeek AI
                        </span>
                      </div>

                      {/* Hero Before / After Diff */}
                      <div className="space-y-1.5 rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-3.5 dark:border-white/[0.08] dark:bg-white/[0.03]">
                        <div className="font-mono text-[10px] font-medium text-zinc-500">
                          {isZh ? "Hero 标题直改建议" : "Hero Copy Rewrite"}
                        </div>
                        <div className="rounded-lg bg-red-500/10 px-2.5 py-1.5 text-[11px] text-red-700 line-through dark:text-red-300/90">
                          {isZh
                            ? "下一代 AI 驱动的智能效率工作流平台"
                            : "The next-gen AI-powered productivity workspace"}
                        </div>
                        <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-200">
                          {isZh
                            ? "3 分钟把长视频切成 10 条带字幕短视频，免费试 3 次"
                            : "Turn 1 podcast into 10 captioned shorts in 3 mins — free trial"}
                        </div>
                      </div>

                      {/* Trust Gap + CTA */}
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-[11px] dark:border-amber-500/20 dark:bg-amber-500/[0.07]">
                        <span className="truncate font-medium text-amber-800 dark:text-amber-200">
                          {isZh
                            ? "⚠️ 信任赤字：缺演示动图 + 7 天退款承诺"
                            : "⚠️ Trust gap: missing demo GIF & refund guarantee"}
                        </span>
                        <Link
                          href="/launch?tab=roast"
                          className="shrink-0 font-mono text-[10px] font-bold text-emerald-700 hover:underline dark:text-emerald-400"
                        >
                          {isZh ? "去测我的 →" : "Try →"}
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* Mini Bento Identity */}
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 font-mono text-sm font-black text-zinc-950">
                            {previewHandle.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5 text-sm font-bold text-zinc-950 dark:text-white">
                              <span>@{previewHandle}</span>
                              <BadgeCheck className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />
                            </div>
                            <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                              {isZh ? "独立创始人 · 公开构建" : "Solo Founder · Building in Public"}
                            </div>
                          </div>
                        </div>
                        <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                          {isZh ? "Stripe 已验真" : "Stripe Verified"}
                        </span>
                      </div>

                      {/* Mini Bento MRR + Heatmap Grid */}
                      <div className="mt-4 grid grid-cols-2 gap-3">
                        <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-3.5 dark:border-white/[0.08] dark:bg-white/[0.03]">
                          <div className="font-mono text-[10px] font-medium text-zinc-500">
                            {isZh ? "已验真月收" : "Verified MRR"}
                          </div>
                          <div className="mt-1 font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                            $12.4k
                          </div>
                          <div className="mt-1 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300/80">
                            +24% MoM ↑
                          </div>
                        </div>
                        <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-3.5 dark:border-white/[0.08] dark:bg-white/[0.03]">
                          <div className="font-mono text-[10px] font-medium text-zinc-500">
                            {isZh ? "持续提交热力" : "Shipping Streak"}
                          </div>
                          <div className="mt-2 grid grid-cols-7 gap-1">
                            {[
                              1, 3, 2, 4, 2, 1, 3, 0, 2, 4, 3, 2, 4, 3, 2, 3, 4,
                              4, 2, 3, 4,
                            ].map((lvl, idx) => (
                              <span
                                key={idx}
                                className={cn(
                                  "h-2.5 w-2.5 rounded-[2px]",
                                  lvl === 0
                                    ? "bg-zinc-200 dark:bg-zinc-800"
                                    : lvl === 1
                                      ? "bg-emerald-200 dark:bg-emerald-950"
                                      : lvl === 2
                                        ? "bg-emerald-400 dark:bg-emerald-700"
                                        : lvl === 3
                                          ? "bg-emerald-500"
                                          : "bg-emerald-600 dark:bg-emerald-300"
                                )}
                              />
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Mini Shipped Products */}
                      <div className="mt-3 space-y-2">
                        <div className="flex items-center justify-between rounded-xl border border-zinc-200/80 bg-zinc-50/80 px-3 py-2 dark:border-white/[0.08] dark:bg-white/[0.03]">
                          <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                            ⚡ ShipKit Pro
                          </span>
                          <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                            $8.9k/mo
                          </span>
                        </div>
                        <div className="flex items-center justify-between rounded-xl border border-zinc-200/80 bg-zinc-50/80 px-3 py-2 dark:border-white/[0.08] dark:bg-white/[0.03]">
                          <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                            📊 PulseMetrics
                          </span>
                          <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                            $3.5k/mo
                          </span>
                        </div>
                      </div>
                    </>
                  )}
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
              <span>{isZh ? "盈利项目" : "Products"}</span>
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
              <span>{isZh ? "营收榜" : "MRR Board"}</span>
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
              <span>{isZh ? "创作者" : "Makers"}</span>
            </button>
          </div>
        </div>

        {/* Dedicated Search + Mode Toolbar */}
        <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {directoryMode === "projects" ? (
            <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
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
                  ["under_2k", isZh ? "新手可抄 <$2k" : "Starter <$2k"],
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
                    "shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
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
            <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
              {(() => {
                const verifiedMakerCount = makers.filter(
                  (m) => m.revenueSource !== "public_reported"
                ).length;
                const makerPills: [FilterMode, string][] = [
                  ["all", dict.home.filterAll],
                  ["curated", dict.home.filterCurated],
                  ...(verifiedMakerCount > 0
                    ? ([["verified", dict.home.filterVerified]] as [FilterMode, string][])
                    : []),
                  ["exits", dict.home.filterExits],
                  ["hire", locale === "zh" ? "可接单 / 联创" : "Hire / Collab"],
                ];
                return makerPills.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={cn(
                    "shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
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
                className="h-10 w-full rounded-xl border border-zinc-200 bg-white pl-9 pr-3 text-base text-zinc-900 placeholder:text-xs placeholder:text-zinc-400 focus:border-emerald-500/50 focus:outline-none sm:h-9 sm:text-xs dark:border-white/10 dark:bg-[#0C0C10] dark:text-zinc-100 dark:placeholder:text-zinc-500"
              />
            </div>

            {directoryMode === "projects" ? (
              <button
                type="button"
                onClick={() => window.dispatchEvent(new Event("ihcv:open-submit"))}
                className="inline-flex h-10 shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 font-mono text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-500/20 sm:h-9 dark:text-emerald-300"
              >
                <span>{isZh ? "+ 提交项目" : "+ Submit"}</span>
              </button>
            ) : (
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortMode)}
                aria-label="Sort makers"
                className="h-10 shrink-0 rounded-xl border border-zinc-200 bg-white px-2.5 font-mono text-[11px] font-medium text-zinc-700 focus:outline-none sm:h-9 dark:border-white/10 dark:bg-[#0C0C10] dark:text-zinc-300"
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

        {directoryMode === "projects" ? (
          <>
            {/* Cold-Start Acquisition Channel Filter Strip */}
            <div className="-mx-4 mt-3 flex items-center gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
              <span className="mr-1 shrink-0 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                {isZh ? "冷启动渠道" : "Channel"}
              </span>
              {(
                [
                  ["all", isZh ? "全部" : "All"],
                  ...(
                    [
                      "seo",
                      "x_social",
                      "ph_community",
                      "ecosystem",
                      "aso",
                    ] as const
                  )
                    .map((ch) => ({
                      ch,
                      count: allProjects.filter((p) => p.channels.includes(ch))
                        .length,
                    }))
                    .filter((x) => x.count > 0)
                    .map(({ ch, count }) => [
                      ch,
                      `${isZh ? CHANNEL_LABELS[ch].zh : CHANNEL_LABELS[ch].en} (${count})`,
                    ]),
                ] as [AcquisitionChannel, string][]
              ).map(([chKey, chLabel]) => (
                <button
                  key={chKey}
                  type="button"
                  onClick={() => setChannelFilter(chKey)}
                  className={cn(
                    "whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors",
                    channelFilter === chKey
                      ? "bg-emerald-500/15 text-emerald-700 ring-1 ring-emerald-500/35 dark:text-emerald-300"
                      : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.05] dark:hover:text-white"
                  )}
                >
                  {chLabel}
                </button>
              ))}
            </div>

            {/* Profitable Projects Grid */}
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProjects
                .slice(0, visibleProjectsCount)
                .map(({ product, maker, storySlug, firstDollar, channels, isFresh }) => {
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
                        {product.users && (
                          <div
                            title={product.users}
                            className="mt-1 inline-flex items-center justify-end gap-1 font-mono text-[10px] text-zinc-500 dark:text-zinc-400"
                          >
                            <Users className="h-3 w-3 shrink-0 text-cyan-600/80 dark:text-cyan-400/80" />
                            <span className="max-w-[116px] truncate">
                              {product.users}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {tText(product.tagline)}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {channels[0] && (
                        <span className="rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                          {isZh
                            ? CHANNEL_LABELS[channels[0]].zh
                            : CHANNEL_LABELS[channels[0]].en}
                        </span>
                      )}
                      {product.techStack.slice(0, 2).map((tech) => (
                        <span
                          key={tech}
                          className="rounded-md border border-zinc-200/80 bg-zinc-50 px-2 py-0.5 font-mono text-[10px] text-zinc-600 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-400"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>

                    {firstDollar && (
                      <div className="mt-2.5 rounded-lg bg-zinc-100/80 px-2.5 py-1.5 dark:bg-white/[0.035]">
                        <p className="truncate text-[11px] text-zinc-600 dark:text-zinc-400">
                          <span className="mr-1 font-semibold text-emerald-600 dark:text-emerald-400">
                            {isZh ? "第一桶金：" : "1st $: "}
                          </span>
                          {tText(firstDollar)}
                        </p>
                      </div>
                    )}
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
                    setChannelFilter("all");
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
                              ? "text-amber-600 dark:text-amber-400"
                              : idx === 1
                                ? "text-zinc-600 dark:text-zinc-300"
                                : idx === 2
                                  ? "text-amber-700 dark:text-amber-500"
                                  : "text-zinc-500 dark:text-zinc-400"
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
                              {p.users && (
                                <span className="hidden font-mono text-[10px] text-zinc-400 lg:inline dark:text-zinc-500">
                                  · {p.users}
                                </span>
                              )}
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
                              <div className="text-[10px]">
                                {isZh ? "年度提交" : "commits/yr"}
                              </div>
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
                        <span>
                          {isZh ? `${activeCount} 款在线` : `${activeCount} active`}
                        </span>
                        {exitCount > 0 && (
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            {isZh
                              ? `${exitCount} 次出售`
                              : `${exitCount} exit${exitCount > 1 ? "s" : ""}`}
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
            {isZh ? "暂无匹配的独立开发者。" : "No matching makers found."}{" "}
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setFilter("all");
                setPeerTier("all");
              }}
              className="font-semibold text-emerald-600 underline dark:text-emerald-400"
            >
              {isZh ? "重置筛选" : "Reset filters"}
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

      {/* Real Founder Showcase & Early Adopter Invitation (No Fake Testimonials) */}
      <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
        <div className="grid gap-4 md:grid-cols-2">
          <Link
            href="/talljack"
            className="group flex flex-col justify-between rounded-3xl border border-emerald-500/30 bg-white/95 p-6 transition-all hover:border-emerald-500/60 hover:shadow-md dark:bg-[#0B0B0F]"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                  <BadgeCheck className="h-3.5 w-3.5" />
                  {isZh ? "真实在用样板 · 站长履历" : "Live Founder CV · Dogfooding"}
                </span>
                <span className="font-mono text-[11px] text-zinc-400 group-hover:text-emerald-500">
                  indiehackers.cv/talljack →
                </span>
              </div>
              <h3 className="mt-3 text-base font-bold text-zinc-950 dark:text-white">
                {isZh
                  ? "先看站长本人的真实履历长什么样"
                  : "See the founder's real live CV first"}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                {isZh
                  ? "与其放无法核验的匿名好评，不如直接点进我的公开主页：挂着 X 关注雷达、EchoType、iOS App 和真实 GitHub 提交记录，从 $0 开始 Build in Public。"
                  : "Instead of unverifiable testimonials, inspect my own live profile: real shipped Chrome extensions, iOS apps, and GitHub commit history built in public from $0."}
              </p>
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-3.5 dark:border-white/[0.06]">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 font-mono text-[11px] font-bold text-white">
                  TJ
                </span>
                <div>
                  <div className="text-xs font-bold text-zinc-950 dark:text-white">
                    Talljack (@Talljackcv)
                  </div>
                  <div className="font-mono text-[10px] text-zinc-500">
                    {isZh ? "indiehackers.cv 作者 · 全栈 & iOS 独立开发" : "Maker of indiehackers.cv · Full-Stack & iOS"}
                  </div>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-emerald-500" />
            </div>
          </Link>

          <Link
            href="/dashboard"
            className="group flex flex-col justify-between rounded-3xl border border-zinc-200/90 bg-white/90 p-6 transition-all hover:border-emerald-500/40 hover:shadow-md dark:border-white/[0.08] dark:bg-[#0B0B0F]"
          >
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-600 dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-300">
                {isZh ? "早期种子创作者招募" : "Early Makers Showcase"}
              </span>
              <h3 className="mt-3 text-base font-bold text-zinc-950 dark:text-white">
                {isZh
                  ? "免费认领你的短链，成为首批展示的真实 Builder"
                  : "Claim your handle free & get featured as an early builder"}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                {isZh
                  ? "无论你现在是 $0 起步还是已有稳定订阅，只要挂上至少 1 个真实作品并分享你的主页，前 20 位创作者可免费获得首页推荐位展示。"
                  : "Whether you're at $0 or scaling MRR, add at least one real shipped product to your CV — the first 20 verified builders get featured here for free."}
              </p>
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-3.5 font-mono text-xs font-semibold text-emerald-600 dark:border-white/[0.06] dark:text-emerald-400">
              <span>{isZh ? "2 分钟创建我的公开 CV →" : "Create my public CV in 2 min →"}</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </div>
          </Link>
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
                    a: "非常适合！你可以先免费浏览全球赚钱项目库与公开样篇拆解寻找方向，免登录体验 5 秒落地页转化诊断与 6 平台首发文案，同时免费认领 indiehackers.cv/你的名字 主页，用 GitHub 提交热力图开始 Build in Public。",
                  },
                  {
                    q: "升级 Pro 解锁了什么？支持随时取消或退款吗？",
                    a: "Pro（$5/月、$29/年或 $39 早鸟终身买断）一次解锁全部 24+ 篇创始人深度冷启动拆解、Lv.3–6 实战模板、无限次独立开发 Agent + 实时联网 Research、无限次 5 秒落地页诊断与 6 平台首发文案、自定义域名与白标履历。Stripe 随时一键取消，7 天内不满意发邮件全额退款。",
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
                    a: "Yes! Browse Starter <$2k profitable products and cold-start channels, claim your free indiehackers.cv/handle CV with GitHub proof-of-work, and run our 5-second Landing Page Audit & 6-platform Launch Copy generator free.",
                  },
                  {
                    q: "What does Pro unlock, and can I cancel or get a refund?",
                    a: "Pro ($5/mo, $29/yr, or $39 Early Bird Lifetime) unlocks all 24+ full founder playbooks, Lv.3–6 launch templates, unlimited Indie Agent + live web Research, unlimited 5s Page Audits & 6-platform Launch Copy, custom domain, and white-label CVs. Cancel anytime in Stripe Billing Portal, backed by our 7-day refund guarantee.",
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
        <div className="relative overflow-hidden rounded-3xl border border-emerald-500/25 bg-gradient-to-br from-emerald-50/90 via-white to-cyan-50/60 p-8 sm:p-12 dark:from-[#0D1412] dark:via-[#0A0A0E] dark:to-[#0B1016]">
          <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-emerald-500/15 blur-3xl" />
          <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <div className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
                <TrendingUp className="h-3.5 w-3.5" />
                <span>Build in Public Engine</span>
              </div>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-white">
                {dict.home.howItWorksTitle}
              </h2>
            </div>
            <Link
              href="/dashboard"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-zinc-950 px-5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-zinc-800 dark:bg-emerald-400 dark:text-zinc-950 dark:shadow-[0_0_25px_rgba(52,211,153,0.3)] dark:hover:bg-emerald-300"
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
                className="rounded-2xl border border-zinc-200/80 bg-white/90 p-5 shadow-2xs dark:border-white/[0.08] dark:bg-white/[0.03] dark:shadow-none"
              >
                <h3 className="text-base font-semibold text-zinc-950 dark:text-white">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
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
