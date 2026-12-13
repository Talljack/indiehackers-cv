"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  GitCommitHorizontal,
  Globe,
  Image as ImageIcon,
  LayoutDashboard,
  Loader2,
  Mail,
  MapPin,
  Printer,
  Send,
  Share2,
  Skull,
  Sparkles,
  Star,
  Tag,
  Trophy,
  X,
} from "lucide-react";
import type { MakerProfile, ProfileTheme } from "@/types/profile";
import { useI18n } from "@/lib/i18n/context";
import { useSiteTheme } from "@/lib/theme/context";
import { trackProfileEvent } from "@/lib/analytics";
import { cn, formatMrr, formatNumber, slugifyUsername } from "@/lib/utils";
import { ProductIcon } from "@/components/ProductIcon";
import { LaunchTrophiesWall } from "@/components/LaunchTrophiesWall";

const LOCAL_PROFILES_KEY = "ihcv_local_profiles_v1";

function InteractiveRevenueChart({
  data,
  dark,
  activeIndex,
  onHoverIndex,
}: {
  data: { month: string; mrr: number }[];
  dark: boolean;
  activeIndex: number | null;
  onHoverIndex: (idx: number | null) => void;
}) {
  if (data.length < 2) return null;
  const max = Math.max(...data.map((d) => d.mrr), 1);
  const min = Math.min(...data.map((d) => d.mrr), 0);
  const range = Math.max(max - min, 1);
  const width = 340;
  const height = 96;
  const padY = 12;

  const coords = data.map((d, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - padY - ((d.mrr - min) / range) * (height - padY * 2);
    return { x, y, ...d };
  });

  const linePoints = coords
    .map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`)
    .join(" ");
  const areaPoints = `0,${height} ${linePoints} ${width},${height}`;
  const selected = activeIndex !== null ? coords[activeIndex] : null;

  return (
    <div className="mt-4" onMouseLeave={() => onHoverIndex(null)}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-24 w-full overflow-visible"
        role="img"
        aria-label="Interactive MRR growth trend"
      >
        <defs>
          <linearGradient id="mrrGradInteractive" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#34D399" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#34D399" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={areaPoints} fill="url(#mrrGradInteractive)" />
        <polyline
          fill="none"
          stroke="#34D399"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={linePoints}
        />

        {selected && (
          <line
            x1={selected.x}
            y1={0}
            x2={selected.x}
            y2={height}
            stroke="#34D399"
            strokeOpacity="0.35"
            strokeDasharray="3 3"
          />
        )}

        {coords.map((c, idx) => {
          const isHot = activeIndex === idx;
          return (
            <g
              key={c.month}
              className="cursor-pointer"
              onMouseEnter={() => onHoverIndex(idx)}
            >
              <rect
                x={c.x - 24}
                y={0}
                width={48}
                height={height}
                fill="transparent"
              />
              {isHot && (
                <circle
                  cx={c.x}
                  cy={c.y}
                  r="9"
                  fill="#34D399"
                  fillOpacity="0.22"
                />
              )}
              <circle
                cx={c.x}
                cy={c.y}
                r={isHot ? "4.5" : "3"}
                fill={dark ? "#0B0B0F" : "#FFFFFF"}
                stroke="#34D399"
                strokeWidth="2.5"
              />
            </g>
          );
        })}
      </svg>

      <div className="mt-1.5 flex justify-between font-mono text-[10px]">
        {data.map((d, idx) => (
          <button
            key={d.month}
            type="button"
            onMouseEnter={() => onHoverIndex(idx)}
            className={cn(
              "transition-colors",
              activeIndex === idx
                ? "font-bold text-emerald-400"
                : "opacity-45 hover:opacity-80"
            )}
          >
            {d.month}
          </button>
        ))}
      </div>
    </div>
  );
}

function InteractiveGithubHeatmap({
  cells,
  days,
  dark,
  isZh,
}: {
  cells: number[];
  days?: { date: string; count: number; level: number }[];
  dark: boolean;
  isZh: boolean;
}) {
  const [hovered, setHovered] = useState<{
    level: number;
    date?: string;
    count?: number;
  } | null>(null);
  const paletteLight = [
    "bg-zinc-100",
    "bg-emerald-200",
    "bg-emerald-400",
    "bg-emerald-500",
    "bg-emerald-700",
  ];
  const paletteDark = [
    "bg-white/[0.05]",
    "bg-emerald-950/90",
    "bg-emerald-800/90",
    "bg-emerald-500",
    "bg-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.5)]",
  ];
  const palette = dark ? paletteDark : paletteLight;
  const hasExactDays = Array.isArray(days) && days.length > 0;
  const items = hasExactDays
    ? days.slice(-182)
    : cells.map((level) => ({ level, date: undefined, count: undefined }));

  return (
    <div>
      <div className="mt-4 overflow-x-auto pb-1">
        <div
          className={cn(
            "grid grid-flow-col grid-rows-7",
            hasExactDays ? "min-w-[380px] gap-1" : "gap-1.5"
          )}
          aria-label="GitHub contribution heatmap"
          onMouseLeave={() => setHovered(null)}
        >
          {items.map((item, i) => (
            <div
              key={item.date || i}
              onMouseEnter={() => setHovered(item)}
              className={cn(
                "aspect-square rounded-[3px] transition-transform duration-150 hover:scale-125",
                palette[Math.min(4, Math.max(0, item.level))]
              )}
            />
          ))}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between font-mono text-[10px] opacity-65">
        <span>
          {hovered === null
            ? hasExactDays
              ? isZh
                ? "近 26 周真实 GitHub 提交热力图（悬停看每日次数）"
                : "Last 26 weeks real GitHub contributions (hover for exact count)"
              : isZh
                ? "近 12 周交付活跃度"
                : "Last 12 weeks shipping pulse"
            : hovered.date !== undefined
              ? `${hovered.date} · ${hovered.count ?? 0} ${isZh ? "次提交" : "contributions"}`
              : hovered.level === 0
                ? isZh
                  ? "休息日"
                  : "Rest day"
                : `${hovered.level * 3}–${hovered.level * 5} commits`}
        </span>
        <div className="flex items-center gap-1">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((l) => (
            <span key={l} className={cn("h-2 w-2 rounded-[2px]", palette[l])} />
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  );
}

export function BentoProfileClient({
  initialProfile,
  requestedUsername,
}: {
  initialProfile: MakerProfile | null;
  requestedUsername: string;
}) {
  const { locale, dict, tText } = useI18n();
  const isZh = locale === "zh";
  const { theme: siteTheme } = useSiteTheme();
  const [profile, setProfile] = useState<MakerProfile | null>(initialProfile);
  const [copied, setCopied] = useState(false);
  const [copiedBadge, setCopiedBadge] = useState(false);
  const [copiedHeatmap, setCopiedHeatmap] = useState(false);
  const [copiedWidget, setCopiedWidget] = useState(false);
  const [themeOverride, setThemeOverride] = useState<ProfileTheme | null>(null);
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [inqName, setInqName] = useState("");
  const [waitlistEmail, setWaitlistEmail] = useState("");
  const [waitlistSending, setWaitlistSending] = useState(false);
  const [waitlistMsg, setWaitlistMsg] = useState<string | null>(null);
  const [shipTimeline, setShipTimeline] = useState<
    {
      id: string;
      weekLabel: string;
      mrrCurrent: number;
      mrrDelta: number;
      commitsCount: number;
      highlight: string;
      kudosCount: number;
      createdAt: string;
    }[]
  >([]);
  const [makerStreakWeeks, setMakerStreakWeeks] = useState<number>(
    initialProfile?.streakWeeks ?? 0
  );

  useEffect(() => {
    if (!profile?.username) return;
    fetch(`/api/ship-feed?username=${encodeURIComponent(profile.username)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.posts) setShipTimeline(d.posts);
        if (typeof d?.streakWeeks === "number") setMakerStreakWeeks(d.streakWeeks);
      })
      .catch(() => {});
  }, [profile?.username]);

  const handleJoinWaitlist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !waitlistEmail.trim()) return;
    setWaitlistSending(true);
    setWaitlistMsg(null);
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: profile.username,
          email: waitlistEmail.trim(),
          productName: profile.products[0]?.name,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setWaitlistMsg(data.error || (isZh ? "提交失败" : "Failed to join"));
      } else {
        setWaitlistMsg(
          isZh
            ? `已加入早鸟名单（共 ${data.count} 位关注者），上线第一时间通知你！`
            : `You're on the early-access list (${data.count} joined)!`
        );
        setWaitlistEmail("");
      }
    } catch {
      setWaitlistMsg(isZh ? "网络异常，请重试" : "Network error");
    } finally {
      setWaitlistSending(false);
    }
  };
  const [inqEmail, setInqEmail] = useState("");
  const [inqIntent, setInqIntent] = useState<
    "hire" | "acquire" | "sponsor" | "collab"
  >("collab");
  const [inqBudget, setInqBudget] = useState("");
  const [inqMessage, setInqMessage] = useState("");
  const [inqSending, setInqSending] = useState(false);
  const [inqStatus, setInqStatus] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (initialProfile) return;
    try {
      const raw = localStorage.getItem(LOCAL_PROFILES_KEY);
      if (!raw) return;
      const map = JSON.parse(raw) as Record<string, MakerProfile>;
      const localMatch = map[requestedUsername.toLowerCase()];
      if (localMatch) {
        setProfile(localMatch);
        setThemeOverride(localMatch.theme);
      }
    } catch {
      // ignore storage errors
    }
  }, [initialProfile, requestedUsername]);

  useEffect(() => {
    if (!profile?.username) return;
    trackProfileEvent({
      username: profile.username,
      eventType: "view",
    });
  }, [profile?.username]);

  if (!profile) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
          <Sparkles className="h-6 w-6" />
        </div>
        <h1 className="mt-4 font-mono text-2xl font-bold text-zinc-950 dark:text-white">
          indiehackers.cv/{requestedUsername}
        </h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          This handle is currently available! Claim it now and publish your
          Bento Proof-of-Work CV in 2 minutes.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Link
            href={`/dashboard?claim=${encodeURIComponent(requestedUsername)}`}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-400 px-5 text-sm font-bold text-zinc-950 hover:bg-emerald-300"
          >
            <span>{dict.hero.claimBtn}</span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>
          <Link
            href="/"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-white/15 dark:bg-white/5 dark:text-zinc-200 dark:hover:bg-white/10"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </Link>
        </div>
      </div>
    );
  }

  const activeTheme: ProfileTheme =
    themeOverride ??
    profile.theme ??
    (siteTheme === "light" ? "minimal" : "terminal");
  const isDark = activeTheme === "terminal";
  const isPaper = activeTheme === "paper";

  const canvasClass = isDark
    ? "bg-[#050507] text-zinc-100"
    : isPaper
      ? "bg-[#F6F2EA] text-stone-900"
      : "bg-[#FAFAFA] text-zinc-950";

  const cardClass = isDark
    ? "border-white/[0.08] bg-[#0B0B0F]/95 text-zinc-100 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)] hover:border-emerald-500/30"
    : isPaper
      ? "border-stone-300/80 bg-[#FFFDF9] text-stone-900 hover:border-stone-400"
      : "border-zinc-200/90 bg-white text-zinc-950 hover:border-zinc-300";

  const mutedText = isDark
    ? "text-zinc-400"
    : isPaper
      ? "text-stone-600"
      : "text-zinc-600";

  const activeProducts = profile.products.filter((p) => p.status === "active");
  const acquiredProducts = profile.products.filter(
    (p) => p.status === "acquired"
  );
  const graveyardProducts = profile.products.filter(
    (p) => p.status === "graveyard"
  );

  const displayedMrr =
    hoveredMonthIdx !== null && profile.mrrHistory[hoveredMonthIdx]
      ? profile.mrrHistory[hoveredMonthIdx].mrr
      : profile.totalMrr;
  const displayedMonthLabel =
    hoveredMonthIdx !== null && profile.mrrHistory[hoveredMonthIdx]
      ? profile.mrrHistory[hoveredMonthIdx].month
      : null;

  const ogCardUrl = `/api/og/${encodeURIComponent(profile.username)}?name=${encodeURIComponent(profile.name)}&mrr=${profile.totalMrr}&commits=${profile.githubStats.contributionsLastYear}&tagline=${encodeURIComponent(profile.tagline.en)}&verified=${profile.revenueSource !== "public_reported"}&products=${encodeURIComponent(profile.products.slice(0, 4).map((p) => p.name).join(","))}`;
  const badgeUrl = `/api/badge/${encodeURIComponent(profile.username)}?mrr=${profile.totalMrr}`;

  const handleCopyBadgeMarkdown = async () => {
    const origin = window.location.origin;
    const md = `[![${profile.name} on indiehackers.cv](${origin}${badgeUrl})](${origin}/${profile.username})`;
    await navigator.clipboard.writeText(md);
    setCopiedBadge(true);
    setTimeout(() => setCopiedBadge(false), 1800);
  };

  const handleCopyWidgetSnippet = async () => {
    const origin = window.location.origin;
    const snippet = `<script async src="${origin}/api/widget/${encodeURIComponent(profile.username)}?theme=dark"></script>`;
    await navigator.clipboard.writeText(snippet);
    setCopiedWidget(true);
    setTimeout(() => setCopiedWidget(false), 1800);
  };

  const handleSendInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setInqSending(true);
    setInqStatus(null);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profileUsername: profile.username,
          senderName: inqName,
          senderEmail: inqEmail,
          intent: inqIntent,
          budget: inqBudget || undefined,
          message: inqMessage,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setInqStatus({
          type: "err",
          text: data.error || "Failed to send message.",
        });
      } else {
        setInqStatus({
          type: "ok",
          text: data.isClaimedProfile === false
            ? isZh
              ? `该创作者尚未认领此主页，我们已为您登记合作意向，并将邀请 ${profile.name} 认领后与您联系。`
              : data.notice ||
                `This founder hasn't claimed their page yet. We've queued your inquiry and will invite ${profile.name} to claim & reply.`
            : isZh
              ? `已发送给 ${profile.name}，创作者将直接通过邮件与您联系！`
              : `Your inquiry for ${profile.name} has been delivered!`,
        });
        setInqMessage("");
        setInqBudget("");
      }
    } catch {
      setInqStatus({
        type: "err",
        text: isZh ? "网络异常，请稍后重试。" : "Network error sending message.",
      });
    } finally {
      setInqSending(false);
    }
  };

  const handleCopyLink = async () => {
    const url = `${window.location.origin}/${profile.username}`;
    await navigator.clipboard.writeText(url);
    trackProfileEvent({
      username: profile.username,
      eventType: "share_click",
      targetId: "copy_link",
      targetLabel: "Copy Link",
    });
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleShareX = () => {
    const url = `${window.location.origin}/${profile.username}`;
    const text = `Check out ${profile.name}'s Indie Hacker CV (${formatMrr(profile.totalMrr)}/mo MRR, ${profile.products.length} shipped products) on indiehackers.cv`;
    trackProfileEvent({
      username: profile.username,
      eventType: "share_click",
      targetId: "share_x",
      targetLabel: "Share on X",
    });
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  return (
    <div
      className={cn(
        "relative min-h-screen overflow-hidden pb-24 transition-colors",
        canvasClass
      )}
    >
      {/* Subtle ambient glow in dark mode */}
      {isDark && (
        <>
          <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-50" />
          <div className="pointer-events-none absolute -top-24 left-1/2 h-[340px] w-[700px] -translate-x-1/2 rounded-full bg-emerald-500/10 blur-[120px]" />
        </>
      )}

      {/* Unclaimed Curated Banner */}
      {profile.isCurated && !profile.isClaimed && (
        <div
          className={cn(
            "relative z-10 border-b px-4 py-2.5 text-xs",
            isDark
              ? "border-emerald-500/20 bg-emerald-500/[0.07] text-emerald-200"
              : "border-emerald-200/70 bg-emerald-50/80 text-emerald-900"
          )}
        >
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2">
            <span>{dict.profile.unclaimedBanner}</span>
            <Link
              href={`/dashboard?claim=${encodeURIComponent(profile.username)}`}
              className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 hover:opacity-80"
            >
              <span>{dict.profile.claimThisCv}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      <div className="relative z-10 mx-auto max-w-5xl px-4 pt-8 sm:px-6">
        {/* Top utility row */}
        <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/#directory"
            className={cn(
              "inline-flex items-center gap-1.5 text-xs font-medium hover:underline",
              mutedText
            )}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{dict.nav.explore}</span>
          </Link>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Theme preview switcher */}
            <div
              className={cn(
                "mr-1.5 hidden rounded-xl border p-0.5 font-mono text-[11px] font-medium sm:inline-flex",
                isDark
                  ? "border-white/10 bg-white/[0.04]"
                  : "border-zinc-200 bg-white"
              )}
            >
              {(
                [
                  ["terminal", "Obsidian"],
                  ["minimal", "Minimal"],
                  ["paper", "Paper"],
                ] as const
              ).map(([t, label]) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setThemeOverride(t)}
                  className={cn(
                    "rounded-lg px-2.5 py-1 transition-colors",
                    activeTheme === t
                      ? isDark
                        ? "bg-emerald-400 font-bold text-zinc-950"
                        : "bg-zinc-950 text-white"
                      : "opacity-55 hover:opacity-100"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleCopyLink}
              aria-label={dict.profile.copyLink}
              title={copied ? dict.profile.copied : dict.profile.copyLink}
              className={cn(
                "inline-flex h-8 w-8 items-center justify-center rounded-xl border transition-colors",
                cardClass
              )}
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>

            <a
              href={`/api/cv/${encodeURIComponent(profile.username)}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={isZh ? "查看 JSON 履历 API" : "View JSON CV API"}
              title={isZh ? "JSON 履历 API" : "JSON CV API"}
              className={cn(
                "hidden h-8 w-8 items-center justify-center rounded-xl border transition-colors hover:border-emerald-500/50 sm:inline-flex",
                cardClass
              )}
            >
              <Code2 className="h-3.5 w-3.5" />
            </a>

            <button
              type="button"
              onClick={() => window.print()}
              aria-label={isZh ? "打印 / 导出 PDF 简历" : "Export PDF Resume"}
              title={isZh ? "导出 PDF 简历" : "Export PDF Resume"}
              className={cn(
                "hidden h-8 w-8 items-center justify-center rounded-xl border transition-colors sm:inline-flex",
                cardClass
              )}
            >
              <Printer className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                setInqStatus(null);
                setInqIntent(
                  profile.status === "open_to_acquire"
                    ? "acquire"
                    : profile.status === "open_to_work"
                      ? "hire"
                      : profile.status === "sponsor_me"
                        ? "sponsor"
                        : "collab"
                );
                setContactModalOpen(true);
              }}
              aria-label={isZh ? "联系合作 / 收购 / 赞助" : "Contact / Hire / Sponsor"}
              title={isZh ? "联系合作 / 收购 / 赞助" : "Contact / Hire / Sponsor"}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors hover:border-emerald-500/50",
                cardClass
              )}
            >
              <Mail className="h-3.5 w-3.5 text-emerald-500" />
              <span className="hidden sm:inline">
                {profile.status === "open_to_acquire"
                  ? isZh
                    ? "收购尽调"
                    : "Inquire Acquire"
                  : profile.status === "open_to_work"
                    ? isZh
                      ? "洽谈合作"
                      : "Hire / Collab"
                    : profile.status === "sponsor_me"
                      ? isZh
                        ? "广告赞助"
                        : "Sponsor"
                      : isZh
                        ? "联系合作"
                        : "Contact"}
              </span>
            </button>

            <Link
              href="/dashboard"
              aria-label={isZh ? "进入工作台管理主页与认证" : "Open Dashboard Studio"}
              title={isZh ? "进入工作台（编辑主页 / 认证 / 战绩墙）" : "Open Dashboard Studio"}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors hover:border-emerald-500/50",
                cardClass
              )}
            >
              <LayoutDashboard className="h-3.5 w-3.5 text-emerald-500" />
              <span>{isZh ? "工作台" : "Dashboard"}</span>
            </Link>

            <button
              type="button"
              onClick={() => setShareModalOpen(true)}
              aria-label={dict.profile.downloadCard}
              title={dict.profile.downloadCard}
              className={cn(
                "inline-flex h-8 w-8 items-center justify-center rounded-xl border transition-colors",
                cardClass
              )}
            >
              <ImageIcon className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setShareModalOpen(true)}
              aria-label={dict.profile.shareOnX}
              className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-emerald-400 px-3 text-xs font-bold text-zinc-950 shadow-[0_0_18px_rgba(52,211,153,0.3)] transition-colors hover:bg-emerald-300"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>{dict.profile.shareOnX}</span>
            </button>
          </div>
        </div>

        {/* Main 12-Column Bento Grid */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          {/* 1. Identity Card */}
          <div
            className={cn(
              "bento-card flex flex-col justify-between rounded-3xl border p-6 backdrop-blur-md md:col-span-7",
              cardClass
            )}
          >
            <div>
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  {profile.avatarUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={profile.avatarUrl}
                      alt={profile.name}
                      className="h-16 w-16 shrink-0 rounded-2xl object-cover shadow-lg ring-1 ring-white/15"
                    />
                  ) : (
                    <div
                      className={cn(
                        "flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-xl font-bold text-white shadow-lg ring-1 ring-white/15",
                        profile.avatarGradient
                      )}
                    >
                      {profile.avatarInitials}
                    </div>
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="text-2xl font-bold tracking-tight">
                        {profile.name}
                      </h1>
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-400">
                        <BadgeCheck className="h-3.5 w-3.5" />
                        {profile.revenueSource === "stripe_verified"
                          ? dict.profile.verifiedStripe
                          : profile.revenueSource === "lemonsqueezy_verified"
                            ? dict.profile.verifiedLemon
                            : profile.revenueSource === "polar_verified"
                              ? "Polar Verified"
                              : profile.revenueSource === "paddle_verified"
                                ? "Paddle Verified"
                                : profile.revenueSource === "revenuecat_verified"
                                  ? "RevenueCat Verified"
                                  : profile.revenueSource === "creem_verified"
                                    ? "Creem Verified"
                                    : dict.profile.publicReported}
                      </span>
                    </div>
                    <div
                      className={cn(
                        "mt-1 flex flex-wrap items-center gap-3 font-mono text-xs",
                        mutedText
                      )}
                    >
                      <span className={isDark ? "text-emerald-400/90" : ""}>
                        indiehackers.cv/{profile.username}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {profile.location}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <p className="mt-5 text-base font-semibold leading-snug">
                {tText(profile.tagline)}
              </p>
              <p className={cn("mt-2.5 text-sm leading-relaxed", mutedText)}>
                {tText(profile.bio)}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-current/10 pt-4">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34D399]" />
                {dict.profile.statusLabels[profile.status]}
              </span>

              <div className="flex flex-wrap items-center gap-2">
                {profile.xHandle &&
                  (!profile.activePlatforms || profile.activePlatforms.includes("x")) && (
                  <a
                    href={`https://x.com/${profile.xHandle}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="X / Twitter"
                    onClick={() =>
                      trackProfileEvent({
                        username: profile.username,
                        eventType: "product_click",
                        targetId: "social:x",
                        targetLabel: `𝕏 X (@${profile.xHandle})`,
                      })
                    }
                    className={cn(
                      "inline-flex h-8 items-center gap-1 rounded-xl border px-2.5 font-mono text-xs transition-colors hover:border-emerald-500/40",
                      cardClass
                    )}
                  >
                    <span>𝕏</span>
                    <span>@{profile.xHandle}</span>
                  </a>
                )}
                {profile.producthuntHandle &&
                  (!profile.activePlatforms ||
                    profile.activePlatforms.includes("producthunt")) && (
                  <a
                    href={`https://www.producthunt.com/@${profile.producthuntHandle}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Product Hunt"
                    onClick={() =>
                      trackProfileEvent({
                        username: profile.username,
                        eventType: "product_click",
                        targetId: "social:producthunt",
                        targetLabel: `P Product Hunt (@${profile.producthuntHandle})`,
                      })
                    }
                    className={cn(
                      "inline-flex h-8 items-center gap-1 rounded-xl border px-2.5 font-mono text-xs transition-colors hover:border-orange-500/45",
                      cardClass
                    )}
                  >
                    <span className="font-bold text-orange-400">P</span>
                    <span>@{profile.producthuntHandle}</span>
                  </a>
                )}
                {profile.linkedinHandle &&
                  (!profile.activePlatforms ||
                    profile.activePlatforms.includes("linkedin")) && (
                  <a
                    href={`https://www.linkedin.com/in/${profile.linkedinHandle}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="LinkedIn"
                    onClick={() =>
                      trackProfileEvent({
                        username: profile.username,
                        eventType: "product_click",
                        targetId: "social:linkedin",
                        targetLabel: `in LinkedIn (${profile.linkedinHandle})`,
                      })
                    }
                    className={cn(
                      "inline-flex h-8 items-center gap-1 rounded-xl border px-2.5 font-mono text-xs transition-colors hover:border-sky-500/45",
                      cardClass
                    )}
                  >
                    <span className="font-bold text-sky-400">in</span>
                    <span>{profile.linkedinHandle}</span>
                  </a>
                )}
                {profile.githubHandle &&
                  (!profile.activePlatforms ||
                    profile.activePlatforms.includes("github")) && (
                  <a
                    href={`https://github.com/${profile.githubHandle}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="GitHub"
                    onClick={() =>
                      trackProfileEvent({
                        username: profile.username,
                        eventType: "product_click",
                        targetId: "social:github",
                        targetLabel: `GH GitHub (${profile.githubHandle})`,
                      })
                    }
                    className={cn(
                      "inline-flex h-8 items-center gap-1 rounded-xl border px-2.5 font-mono text-xs transition-colors hover:border-emerald-500/40",
                      cardClass
                    )}
                  >
                    <GitCommitHorizontal className="h-3.5 w-3.5" />
                    <span>{profile.githubHandle}</span>
                  </a>
                )}
                {profile.appstoreUrl &&
                  /^https?:\/\//i.test(profile.appstoreUrl) &&
                  (!profile.activePlatforms ||
                    profile.activePlatforms.includes("appstore")) && (
                  <a
                    href={profile.appstoreUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="App Store"
                    onClick={() =>
                      trackProfileEvent({
                        username: profile.username,
                        eventType: "product_click",
                        targetId: "social:appstore",
                        targetLabel: "AS App Store",
                      })
                    }
                    className={cn(
                      "inline-flex h-8 items-center gap-1 rounded-xl border px-2.5 font-mono text-xs transition-colors hover:border-blue-500/45",
                      cardClass
                    )}
                  >
                    <span className="font-bold text-blue-400">AS</span>
                    <span>App Store</span>
                  </a>
                )}
                {profile.jikeUrl &&
                  /^https?:\/\//i.test(profile.jikeUrl) &&
                  (!profile.activePlatforms ||
                    profile.activePlatforms.includes("jike")) && (
                  <a
                    href={profile.jikeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={isZh ? "即刻" : "Jike"}
                    onClick={() =>
                      trackProfileEvent({
                        username: profile.username,
                        eventType: "product_click",
                        targetId: "social:jike",
                        targetLabel: isZh ? "即 即刻" : "Jike",
                      })
                    }
                    className={cn(
                      "inline-flex h-8 items-center gap-1 rounded-xl border px-2.5 font-mono text-xs transition-colors hover:border-yellow-500/45",
                      cardClass
                    )}
                  >
                    <span className="font-bold text-yellow-400">即</span>
                    <span>{isZh ? "即刻" : "Jike"}</span>
                  </a>
                )}
                {profile.xiaohongshuUrl &&
                  /^https?:\/\//i.test(profile.xiaohongshuUrl) &&
                  (!profile.activePlatforms ||
                    profile.activePlatforms.includes("xiaohongshu")) && (
                  <a
                    href={profile.xiaohongshuUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={isZh ? "小红书" : "RedNote"}
                    onClick={() =>
                      trackProfileEvent({
                        username: profile.username,
                        eventType: "product_click",
                        targetId: "social:xiaohongshu",
                        targetLabel: isZh ? "红 小红书" : "RedNote",
                      })
                    }
                    className={cn(
                      "inline-flex h-8 items-center gap-1 rounded-xl border px-2.5 font-mono text-xs transition-colors hover:border-rose-500/45",
                      cardClass
                    )}
                  >
                    <span className="font-bold text-rose-400">红</span>
                    <span>{isZh ? "小红书" : "RedNote"}</span>
                  </a>
                )}
                {profile.youtubeUrl &&
                  (!profile.activePlatforms ||
                    profile.activePlatforms.includes("youtube")) &&
                  (() => {
                    const raw = profile.youtubeUrl.trim();
                    const href = /^https?:\/\//i.test(raw)
                      ? raw
                      : `https://youtube.com/${raw.startsWith("@") ? raw : `@${raw}`}`;
                    const isBili = /bilibili\.com/i.test(href);
                    return (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={isBili ? "B站" : "YouTube"}
                        onClick={() =>
                          trackProfileEvent({
                            username: profile.username,
                            eventType: "product_click",
                            targetId: isBili ? "social:bilibili" : "social:youtube",
                            targetLabel: isBili ? "B B站" : "▶ YouTube",
                          })
                        }
                        className={cn(
                          "inline-flex h-8 items-center gap-1 rounded-xl border px-2.5 font-mono text-xs transition-colors",
                          isBili
                            ? "hover:border-pink-500/45"
                            : "hover:border-red-500/45",
                          cardClass
                        )}
                      >
                        <span className={cn("font-bold", isBili ? "text-pink-400" : "text-red-400")}>
                          {isBili ? "B" : "▶"}
                        </span>
                        <span>{isBili ? "B站" : "YouTube"}</span>
                      </a>
                    );
                  })()}
                {profile.website && (
                  <a
                    href={profile.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Website"
                    className={cn(
                      "inline-flex h-8 w-8 items-center justify-center rounded-xl border transition-colors hover:border-emerald-500/40",
                      cardClass
                    )}
                  >
                    <Globe className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* 2. Interactive Verified MRR Card (or $0 Ship-Streak Portfolio summary when shipModeEnabled or MRR is $0 & unverified) */}
          {!profile.shipModeEnabled &&
          (profile.totalMrr > 0 || profile.revenueSource !== "public_reported") ? (
            <div
              className={cn(
                "bento-card flex flex-col justify-between rounded-3xl border p-6 backdrop-blur-md md:col-span-5",
                cardClass,
                isDark && "border-emerald-500/25"
              )}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className={cn(
                      "font-mono text-[11px] font-semibold uppercase tracking-wider",
                      mutedText
                    )}
                  >
                    {displayedMonthLabel
                      ? `${displayedMonthLabel} MRR`
                      : dict.profile.totalMrr}
                  </span>
                  <span className="font-mono text-xs font-semibold text-emerald-400">
                    {dict.profile.arrEstimate}: {formatMrr(displayedMrr * 12)}
                  </span>
                </div>
                <div className="mt-2 font-mono text-4xl font-bold tracking-tight tabular-nums sm:text-5xl">
                  <span className={isDark ? "text-emerald-400" : ""}>
                    {formatMrr(displayedMrr)}
                  </span>
                  <span className={cn("text-base font-normal", mutedText)}>
                    {dict.profile.perMonth}
                  </span>
                </div>
                {profile.verifiedAt && profile.revenueSource !== "public_reported" && (
                  <div className={cn("mt-1.5 font-mono text-[10px]", mutedText)}>
                    {(() => {
                      const diffHrs = Math.max(
                        1,
                        Math.round(
                          (Date.now() - new Date(profile.verifiedAt).getTime()) /
                            3_600_000
                        )
                      );
                      const stale = diffHrs > 24 * 30;
                      const ago =
                        diffHrs < 24
                          ? `${diffHrs}h ago`
                          : `${Math.floor(diffHrs / 24)}d ago`;
                      return stale
                        ? isZh
                          ? `⚠ 验真快照已超过 30 天（${ago}）`
                          : `⚠ Verified snapshot stale (${ago})`
                        : isZh
                          ? `✓ API 实测验真 · 更新于 ${ago}`
                          : `✓ Live API Verified · synced ${ago}`;
                    })()}
                  </div>
                )}
              </div>

              {profile.mrrHistory.length >= 2 ? (
                <InteractiveRevenueChart
                  data={profile.mrrHistory}
                  dark={isDark}
                  activeIndex={hoveredMonthIdx}
                  onHoverIndex={setHoveredMonthIdx}
                />
              ) : (
                <div
                  className={cn(
                    "mt-5 rounded-2xl border border-dashed px-4 py-4 text-xs",
                    isDark
                      ? "border-white/10 bg-white/[0.02] text-zinc-400"
                      : "border-zinc-200 bg-zinc-50 text-zinc-600"
                  )}
                >
                  {isZh
                    ? "当前仅展示已核验的实时 MRR 快照（拒绝虚构历史折线）。接入 Stripe 只读 Key 后将自动汇总真实 6 个月账单曲线。"
                    : "Showing verified live MRR snapshot (no synthetic curves). Connect a read-only Stripe key to display real 6-month paid invoice history."}
                </div>
              )}
            </div>
          ) : (
            <div
              className={cn(
                "bento-card flex flex-col justify-between rounded-3xl border p-6 backdrop-blur-md md:col-span-5",
                cardClass,
                isDark && "border-emerald-500/25"
              )}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className={cn(
                      "font-mono text-[11px] font-semibold uppercase tracking-wider",
                      mutedText
                    )}
                  >
                    {isZh ? "已上线作品概览" : "Shipped Portfolio"}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-400">
                    <Sparkles className="h-3 w-3" />
                    <span>{isZh ? "持续发布中" : "Shipping Live"}</span>
                  </span>
                </div>
                <div className="mt-2 flex items-baseline gap-2 font-mono text-4xl font-bold tracking-tight tabular-nums sm:text-5xl">
                  <span className={isDark ? "text-emerald-400" : ""}>
                    {activeProducts.length}
                  </span>
                  <span className={cn("text-base font-normal", mutedText)}>
                    {isZh ? "款在线产品" : activeProducts.length === 1 ? "Live Product" : "Live Products"}
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-2.5">
                  <div
                    className={cn(
                      "rounded-2xl border px-3 py-2.5",
                      isDark
                        ? "border-white/[0.08] bg-white/[0.03]"
                        : "border-zinc-200/80 bg-zinc-50/70"
                    )}
                  >
                    <div className={cn("font-mono text-[10px] uppercase", mutedText)}>
                      {isZh ? "开源 Stars" : "Stars"}
                    </div>
                    <div className="mt-0.5 font-mono text-base font-bold tabular-nums">
                      {formatNumber(profile.githubStats.totalStars)}
                    </div>
                  </div>
                  <div
                    className={cn(
                      "rounded-2xl border px-3 py-2.5",
                      isDark
                        ? "border-white/[0.08] bg-white/[0.03]"
                        : "border-zinc-200/80 bg-zinc-50/70"
                    )}
                  >
                    <div className={cn("font-mono text-[10px] uppercase", mutedText)}>
                      {isZh ? "代码仓库" : "Repos"}
                    </div>
                    <div className="mt-0.5 font-mono text-base font-bold tabular-nums">
                      {profile.githubStats.publicRepos}
                    </div>
                  </div>
                  <div
                    className={cn(
                      "rounded-2xl border px-3 py-2.5",
                      isDark
                        ? "border-white/[0.08] bg-white/[0.03]"
                        : "border-zinc-200/80 bg-zinc-50/70"
                    )}
                  >
                    <div className={cn("font-mono text-[10px] uppercase", mutedText)}>
                      {isZh ? "始于" : "Since"}
                    </div>
                    <div className="mt-0.5 font-mono text-base font-bold tabular-nums">
                      {activeProducts.length > 0
                        ? Math.min(...activeProducts.map((p) => p.launchedYear))
                        : new Date().getFullYear()}
                    </div>
                  </div>
                </div>
              </div>

              <div
                className={cn(
                  "mt-5 flex items-center justify-between gap-2 border-t border-current/10 pt-3 font-mono text-[11px]",
                  mutedText
                )}
              >
                <span>
                  {isZh
                    ? "持续构建与发布 · Proof-of-Work 公开履历"
                    : "Building & shipping live · Proof-of-Work CV"}
                </span>
              </div>
            </div>
          )}

          {/* 3. Interactive GitHub Shipping Heatmap (Maker-controlled via Platform Picker & Showcase Modules) */}
          {profile.showGithubHeatmap !== false &&
            (!profile.activePlatforms || profile.activePlatforms.includes("github")) && (
          <div
            className={cn(
              "bento-card rounded-3xl border p-6 backdrop-blur-md md:col-span-7",
              cardClass,
              isDark && "border-emerald-500/20"
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "font-mono text-[11px] font-semibold uppercase tracking-wider",
                    mutedText
                  )}
                >
                  {dict.profile.githubActivity}
                </span>
                {profile.githubHeatmapIsReal && (
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[9px] font-bold text-emerald-500 dark:text-emerald-300">
                    GraphQL LIVE
                  </span>
                )}
              </div>
              <span className="font-mono text-sm font-bold text-emerald-500 dark:text-emerald-400">
                {formatNumber(profile.githubStats.contributionsLastYear)}{" "}
                {dict.profile.contributions}
              </span>
            </div>

            {(typeof profile.githubStats.currentStreak === "number" ||
              typeof profile.githubStats.longestStreak === "number") && (
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="rounded-xl border border-current/10 bg-current/[0.03] px-2.5 py-1.5">
                  <div className={cn("font-mono text-[9px] uppercase", mutedText)}>
                    {isZh ? "🔥 当前连更" : "🔥 Current Streak"}
                  </div>
                  <div className="font-mono text-xs font-bold text-emerald-500 dark:text-emerald-300">
                    {profile.githubStats.currentStreak ?? 0}d
                  </div>
                </div>
                <div className="rounded-xl border border-current/10 bg-current/[0.03] px-2.5 py-1.5">
                  <div className={cn("font-mono text-[9px] uppercase", mutedText)}>
                    {isZh ? "🏆 最长连更" : "🏆 Best Streak"}
                  </div>
                  <div className="font-mono text-xs font-bold">
                    {profile.githubStats.longestStreak ?? 0}d
                  </div>
                </div>
                <div className="rounded-xl border border-current/10 bg-current/[0.03] px-2.5 py-1.5">
                  <div className={cn("font-mono text-[9px] uppercase", mutedText)}>
                    {isZh ? "📅 年活跃天" : "📅 Active Days"}
                  </div>
                  <div className="font-mono text-xs font-bold">
                    {profile.githubStats.activeDays ?? 0}d
                  </div>
                </div>
                <div className="rounded-xl border border-current/10 bg-current/[0.03] px-2.5 py-1.5">
                  <div className={cn("font-mono text-[9px] uppercase", mutedText)}>
                    {isZh ? "⚡ 单日峰值" : "⚡ Peak Day"}
                  </div>
                  <div className="font-mono text-xs font-bold">
                    {profile.githubStats.bestDayCount ?? 0}
                  </div>
                </div>
              </div>
            )}

            <InteractiveGithubHeatmap
              cells={profile.githubStats.heatmap}
              days={profile.githubStats.days}
              dark={isDark}
              isZh={isZh}
            />

            <div
              className={cn(
                "mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-current/10 pt-3 font-mono text-xs",
                mutedText
              )}
            >
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1">
                  <Star className="h-3.5 w-3.5 text-amber-400" />
                  {formatNumber(profile.githubStats.totalStars)}{" "}
                  {dict.profile.stars}
                </span>
                <span>
                  {profile.githubStats.publicRepos} {dict.profile.repos}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const md = `[![GitHub Proof-of-Work](https://indiehackers.cv/api/badge/${encodeURIComponent(profile.username)}/heatmap)](https://indiehackers.cv/${encodeURIComponent(profile.username)})`;
                  void navigator.clipboard.writeText(md);
                  setCopiedHeatmap(true);
                  setTimeout(() => setCopiedHeatmap(false), 1800);
                }}
                aria-label={isZh ? "复制 README 发光热力图 Markdown" : "Copy README Heatmap SVG Markdown"}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-emerald-600 transition-colors hover:bg-emerald-500/20 dark:text-emerald-300"
              >
                {copiedHeatmap ? (
                  <>
                    <Check className="h-3 w-3" />
                    <span>{isZh ? "已复制 README 挂件" : "Copied SVG"}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>{isZh ? "贴进 GitHub README" : "Embed in README"}</span>
                  </>
                )}
              </button>
            </div>
          </div>
          )}

          {/* 4. Tech Stack & Founder Playbook Link */}
          <div
            className={cn(
              "bento-card flex flex-col justify-between rounded-3xl border p-6 backdrop-blur-md",
              profile.showGithubHeatmap !== false &&
              (!profile.activePlatforms || profile.activePlatforms.includes("github"))
                ? "md:col-span-5"
                : "md:col-span-12",
              cardClass
            )}
          >
            <div>
              <span
                className={cn(
                  "font-mono text-[11px] font-semibold uppercase tracking-wider",
                  mutedText
                )}
              >
                {dict.profile.techStack}
              </span>
              <div className="mt-3 flex flex-wrap gap-2">
                {profile.techStack.map((tech) => (
                  <span
                    key={tech}
                    className={cn(
                      "rounded-xl border px-3 py-1.5 font-mono text-xs font-medium transition-colors",
                      isDark
                        ? "border-white/10 bg-white/[0.04] text-zinc-200 hover:border-emerald-500/40"
                        : "border-zinc-200 bg-zinc-50 text-zinc-800"
                    )}
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            {profile.story && (
              <Link
                href={`/stories/${profile.story.slug}`}
                className="group mt-6 flex items-center justify-between gap-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 transition-all hover:border-emerald-400/50 hover:bg-emerald-500/15"
              >
                <div className="flex items-start gap-3">
                  <BookOpen className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                  <div>
                    <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                      {dict.profile.founderStoryCta}
                    </div>
                    <div className="mt-0.5 text-sm font-bold leading-snug">
                      {tText(profile.story.headline)}
                    </div>
                  </div>
                </div>
                <ArrowUpRight className="h-5 w-5 shrink-0 text-emerald-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            )}
          </div>

          {/* 4.5 Launch & Distribution Trophies Wall */}
          {profile.showLaunchTrophies !== false &&
            profile.launchTrophies &&
            profile.launchTrophies.length > 0 && (
            <LaunchTrophiesWall
              trophies={profile.launchTrophies}
              isZh={locale === "zh"}
              isDark={isDark}
              cardClass={cardClass}
              mutedText={mutedText}
            />
          )}

          {/* 5. Active Shipped Products */}
          <div
            className={cn(
              "rounded-3xl border p-6 backdrop-blur-md md:col-span-12",
              cardClass
            )}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-mono text-xs font-bold uppercase tracking-widest">
                {dict.profile.activeProducts} ({activeProducts.length})
              </h2>
            </div>

            <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
              {activeProducts.map((product) => (
                <div
                  key={product.id}
                  role={product.url ? "link" : undefined}
                  tabIndex={product.url ? 0 : undefined}
                  onClick={() => {
                    if (!product.url) return;
                    trackProfileEvent({
                      username: profile.username,
                      eventType: "product_click",
                      targetId: product.id,
                      targetLabel: product.name,
                    });
                    window.open(product.url, "_blank", "noopener,noreferrer");
                  }}
                  onKeyDown={(e) => {
                    if (!product.url) return;
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      trackProfileEvent({
                        username: profile.username,
                        eventType: "product_click",
                        targetId: product.id,
                        targetLabel: product.name,
                      });
                      window.open(product.url, "_blank", "noopener,noreferrer");
                    }
                  }}
                  className={cn(
                    "bento-card flex flex-col justify-between rounded-2xl border p-4.5 transition-all",
                    product.url && "cursor-pointer",
                    isDark
                      ? "border-white/[0.08] bg-white/[0.025] hover:border-emerald-500/35"
                      : "border-zinc-200/80 bg-zinc-50/50 hover:border-zinc-300"
                  )}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <ProductIcon
                          icon={product.icon}
                          name={product.name}
                          url={product.url}
                          size="md"
                          className={cn(
                            "ring-1",
                            isDark
                              ? "bg-white/[0.06] ring-white/10"
                              : "bg-white ring-zinc-200/80"
                          )}
                        />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h3 className="font-bold">{product.name}</h3>
                            {product.url && (
                              <a
                                href={product.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Visit ${product.name}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  trackProfileEvent({
                                    username: profile.username,
                                    eventType: "product_click",
                                    targetId: product.id,
                                    targetLabel: product.name,
                                  });
                                }}
                                className="opacity-50 transition-opacity hover:opacity-100"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            )}
                          </div>
                          <span
                            className={cn("font-mono text-[11px]", mutedText)}
                          >
                            {dict.profile.launched} {product.launchedYear}
                            {product.users ? ` · ${product.users}` : ""}
                          </span>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        {product.mrr > 0 ? (
                          <div className="font-mono text-base font-bold text-emerald-400">
                            {formatMrr(product.mrr)}
                            <span className="text-[11px] font-normal opacity-65">
                              {dict.profile.perMonth}
                            </span>
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-400">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                            <span>
                              {product.url?.includes("apps.apple.com")
                                ? "App Store"
                                : product.url?.includes("github.com")
                                  ? "Open Source"
                                  : "Live"}
                            </span>
                          </span>
                        )}
                      </div>
                    </div>

                    <p className={cn("mt-3 text-xs leading-relaxed", mutedText)}>
                      {tText(product.tagline)}
                    </p>
                  </div>

                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {product.techStack.map((s) => (
                        <span
                          key={s}
                          className={cn(
                            "rounded-md px-2 py-0.5 font-mono text-[10px]",
                            isDark
                              ? "bg-white/[0.06] text-zinc-300"
                              : "bg-zinc-200/70 text-zinc-700"
                          )}
                        >
                          {s}
                        </span>
                      ))}
                    </div>

                    {product.forSale && (
                      <Link
                        href={`/${encodeURIComponent(profile.username)}/${encodeURIComponent(product.slug || slugifyUsername(product.name) || product.id)}/sale`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 font-mono text-[10px] font-bold text-amber-400 transition-colors hover:bg-amber-500/25"
                      >
                        <Tag className="h-3 w-3" />
                        <span>
                          {isZh ? "待售尽调页" : "For Sale Data Room"}
                          {product.askingPrice ? ` · ${product.askingPrice}` : ""}
                        </span>
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 6. Acquired / Exits & Startup Graveyard */}
          {(acquiredProducts.length > 0 || graveyardProducts.length > 0) && (
            <>
              {acquiredProducts.length > 0 && (
                <div
                  className={cn(
                    "rounded-3xl border p-6 backdrop-blur-md",
                    graveyardProducts.length > 0
                      ? "md:col-span-6"
                      : "md:col-span-12",
                    cardClass
                  )}
                >
                  <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-emerald-400">
                    <Trophy className="h-4 w-4" />
                    <span>{dict.profile.acquiredProducts}</span>
                  </div>
                  <div className="mt-4 space-y-3">
                    {acquiredProducts.map((p) => (
                      <div
                        key={p.id}
                        className={cn(
                          "rounded-2xl border p-4",
                          isDark
                            ? "border-emerald-500/20 bg-emerald-500/[0.06]"
                            : "border-emerald-200/70 bg-emerald-50/40"
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 font-bold">
                            <ProductIcon icon={p.icon} name={p.name} url={p.url} size="sm" />
                            <span>{p.name}</span>
                          </div>
                          {p.exitPrice && (
                            <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-mono text-xs font-bold text-emerald-300">
                              {dict.profile.exitedFor} {p.exitPrice}
                            </span>
                          )}
                        </div>
                        <p className={cn("mt-1.5 text-xs", mutedText)}>
                          {tText(p.tagline)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {graveyardProducts.length > 0 && (
                <div
                  className={cn(
                    "rounded-3xl border p-6 backdrop-blur-md",
                    acquiredProducts.length > 0
                      ? "md:col-span-6"
                      : "md:col-span-12",
                    cardClass
                  )}
                >
                  <div
                    className={cn(
                      "flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest",
                      mutedText
                    )}
                  >
                    <Skull className="h-4 w-4" />
                    <span>{dict.profile.graveyardProducts}</span>
                  </div>
                  <div className="mt-4 space-y-3">
                    {graveyardProducts.map((p) => (
                      <div
                        key={p.id}
                        className={cn(
                          "rounded-2xl border border-dashed p-4",
                          isDark
                            ? "border-white/15 bg-white/[0.02]"
                            : "border-zinc-300 bg-zinc-50/60"
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 font-semibold">
                            <ProductIcon icon={p.icon} name={p.name} url={p.url} size="sm" />
                            <span className="line-through opacity-75">
                              {p.name}
                            </span>
                          </div>
                          <span className="font-mono text-[11px] opacity-60">
                            {p.launchedYear}
                          </span>
                        </div>
                        <p className={cn("mt-1.5 text-xs", mutedText)}>
                          {tText(p.tagline)}
                        </p>
                        {p.lesson && (
                          <p className="mt-2 rounded-xl border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
                            💡 {tText(p.lesson)}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* 7. Milestones Timeline */}
          {profile.milestones.length > 0 && (
            <div
              className={cn(
                "rounded-3xl border p-6 backdrop-blur-md md:col-span-12",
                cardClass
              )}
            >
              <h2 className="font-mono text-xs font-bold uppercase tracking-widest">
                {dict.profile.milestones}
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {profile.milestones.map((m, idx) => (
                  <div
                    key={idx}
                    className={cn(
                      "rounded-2xl border p-4",
                      isDark
                        ? "border-white/[0.08] bg-white/[0.025]"
                        : "border-zinc-200/80 bg-zinc-50/50"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold opacity-60">
                        {m.year}
                      </span>
                      {m.metric && (
                        <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-400">
                          {m.metric}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-xs leading-relaxed">
                      {tText(m.title)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
          {/* 7c. Zero-DM Verified Cross-Promo & DoFollow Partner Strip (re-verified on render) */}
          {profile.crossPromoEnabled &&
            (profile.plan === "pro" ||
              profile.plan === "lifetime" ||
              (profile.revenueSource !== "public_reported" &&
                profile.totalMrr >= 100)) && (
            <div
              className={cn(
                "rounded-3xl border p-6 backdrop-blur-md md:col-span-12",
                cardClass,
                isDark && "border-cyan-500/25"
              )}
            >
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-cyan-600 dark:text-cyan-300">
                    <span>🤝 VERIFIED CROSS-PROMO · DOFOLLOW</span>
                  </div>
                  <h2 className="mt-2 text-base font-bold">
                    {isZh
                      ? "认证独立开发者友链 / 周刊互推"
                      : "Verified Indie Cross-Promo & DoFollow Partners"}
                  </h2>
                  <p className={cn("mt-0.5 text-xs", mutedText)}>
                    {isZh
                      ? "仅对已验真 MRR ≥ $100 或 Pro 开发者开放，零站内私信骚扰，直接外链沟通互换流量。"
                      : "Open to Verified MRR >= $100 or Pro makers — direct external contact for newsletter & DoFollow link swaps."}
                  </p>
                </div>
                {profile.crossPromoContact && (
                  <a
                    href={
                      profile.crossPromoContact.includes("@") &&
                      !profile.crossPromoContact.startsWith("http")
                        ? `mailto:${profile.crossPromoContact}?subject=${encodeURIComponent(`Cross-Promo via indiehackers.cv/${profile.username}`)}`
                        : profile.crossPromoContact.startsWith("http")
                          ? profile.crossPromoContact
                          : `https://x.com/${profile.crossPromoContact.replace(/^@/, "")}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 shrink-0 items-center justify-center rounded-xl bg-cyan-400 px-4 font-mono text-xs font-bold text-zinc-950 transition-colors hover:bg-cyan-300"
                  >
                    {isZh ? "一键发起互推 →" : "Propose Swap →"}
                  </a>
                )}
              </div>

              {profile.crossPromoPartners &&
                profile.crossPromoPartners.length > 0 && (
                  <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {profile.crossPromoPartners
                      .filter((partner) => /^https:\/\//i.test(partner.url))
                      .map((partner) => (
                      <a
                        key={`${partner.username}-${partner.url}`}
                        href={partner.url}
                        target="_blank"
                        rel="noopener"
                        className={cn(
                          "flex items-center justify-between gap-2 rounded-2xl border p-3.5 transition-colors hover:border-cyan-500/40",
                          isDark
                            ? "border-white/10 bg-white/[0.02]"
                            : "border-zinc-200 bg-zinc-50/70"
                        )}
                      >
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold">
                            {partner.name}
                          </div>
                          <div className={cn("truncate text-[11px]", mutedText)}>
                            {partner.tagline || `@${partner.username}`}
                          </div>
                        </div>
                        <span className="shrink-0 rounded-md border border-cyan-500/30 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-cyan-600 dark:text-cyan-300">
                          DoFollow
                        </span>
                      </a>
                    ))}
                  </div>
                )}
            </div>
          )}

          {/* 7b. Building MVP Early-Access Waitlist Card (strictly respects waitlistEnabled === false) */}
          {profile.waitlistEnabled !== false &&
            (profile.waitlistEnabled ||
              profile.shipModeEnabled ||
              (!profile.isCurated && profile.totalMrr === 0)) && (
            <div
              className={cn(
                "rounded-3xl border p-6 backdrop-blur-md md:col-span-12",
                cardClass,
                isDark && "border-emerald-500/25"
              )}
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-300">
                    <span>🛠️ BUILDING IN PUBLIC · EARLY ACCESS</span>
                  </div>
                  <h2 className="mt-2 text-base font-bold">
                    {profile.waitlistHeadline ||
                      (isZh
                        ? `加入 ${profile.name} 的早鸟体验名单（Waitlist）`
                        : `Join ${profile.name}'s Early-Access Waitlist`)}
                  </h2>
                  <p className={cn("mt-0.5 text-xs", mutedText)}>
                    {isZh
                      ? "留下邮箱，新版本或 MVP 首发时第一时间通知你，顺便拿早鸟福利。"
                      : "Drop your email to get notified first when the MVP launches."}
                  </p>
                </div>
                <form
                  onSubmit={handleJoinWaitlist}
                  className="flex w-full max-w-md flex-col gap-2 sm:flex-row"
                >
                  <input
                    type="email"
                    required
                    value={waitlistEmail}
                    onChange={(e) => setWaitlistEmail(e.target.value)}
                    placeholder={isZh ? "你的邮箱..." : "you@example.com"}
                    className={cn(
                      "h-10 min-w-0 flex-1 rounded-xl border px-3 text-xs focus:border-emerald-500/60 focus:outline-none",
                      isDark
                        ? "border-white/10 bg-black/50 text-white placeholder:text-zinc-500"
                        : "border-zinc-200 bg-white text-zinc-950 placeholder:text-zinc-400"
                    )}
                  />
                  <button
                    type="submit"
                    disabled={waitlistSending}
                    className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-emerald-400 px-4 text-xs font-bold text-zinc-950 hover:bg-emerald-300 disabled:opacity-50"
                  >
                    {waitlistSending
                      ? "..."
                      : isZh
                        ? "预约早鸟"
                        : "Join Waitlist"}
                  </button>
                </form>
              </div>
              {waitlistMsg && (
                <p className="mt-2.5 text-xs font-medium text-emerald-600 dark:text-emerald-300">
                  {waitlistMsg}
                </p>
              )}
            </div>
          )}

          {/* 7c. Build-in-Public Friday Ship Timeline */}
          {shipTimeline.length > 0 && (
            <div
              className={cn(
                "rounded-3xl border p-6 backdrop-blur-md md:col-span-12",
                cardClass
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-mono text-xs font-bold uppercase tracking-widest">
                  {isZh
                    ? "Build-in-Public 周五交付时间线"
                    : "Build-in-Public Weekly Ship Log"}
                </h2>
                {makerStreakWeeks > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[11px] font-bold text-amber-600 dark:text-amber-300">
                    <span>🔥 {makerStreakWeeks}w Streak</span>
                  </span>
                )}
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {shipTimeline.slice(0, 6).map((item) => (
                  <div
                    key={item.id}
                    className={cn(
                      "rounded-2xl border p-4",
                      isDark
                        ? "border-white/[0.08] bg-white/[0.025]"
                        : "border-zinc-200/80 bg-zinc-50/50"
                    )}
                  >
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        {item.weekLabel}
                      </span>
                      <span className={mutedText}>
                        {item.commitsCount} commits
                        {item.mrrDelta > 0
                          ? ` · +$${item.mrrDelta.toLocaleString()}`
                          : ""}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed">
                      {item.highlight}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        {!(
          (profile.plan === "pro" || profile.plan === "lifetime") &&
          profile.hideBranding
        ) && (
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-current/10 px-4 py-3 text-xs">
            <span className={cn("font-mono text-[11px]", mutedText)}>
              {isZh
                ? "由 indiehackers.cv 驱动 · 独立开发者实时 Proof-of-Work 履历"
                : "Powered by indiehackers.cv · Verified Proof-of-Work CV for Indie Makers"}
            </span>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-emerald-500 hover:underline dark:text-emerald-400"
            >
              <span>
                {isZh ? "免费认领我的主页 →" : "Claim your handle free →"}
              </span>
            </Link>
          </div>
        )}
      </div>

      {/* Tactile X Share Card Modal */}
      {shareModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex min-h-dvh items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          onClick={() => setShareModalOpen(false)}
        >
          <div
            className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/15 bg-[#0C0C11] p-5 text-white shadow-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold">
                  {dict.profile.downloadCard}
                </h3>
                <p className="font-mono text-xs text-zinc-400">
                  indiehackers.cv/{profile.username} · 1200×630 PNG
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShareModalOpen(false)}
                aria-label="Close modal"
                className="rounded-xl p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl border border-white/10 bg-black">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={ogCardUrl}
                alt={`${profile.name} X share card`}
                className="aspect-[1200/630] w-full object-cover"
              />
            </div>

            {/* Live GitHub README / Website SVG Badge */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
              <div className="flex items-center gap-3">
                <span className="font-mono text-[11px] text-zinc-400">
                  GitHub / Site Badge
                </span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={badgeUrl}
                  alt="Verified Indie Badge"
                  className="h-7"
                />
              </div>
              <button
                type="button"
                onClick={handleCopyBadgeMarkdown}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 font-mono text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/20"
              >
                {copiedBadge ? (
                  <Check className="h-3 w-3" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                <span>{copiedBadge ? "Copied MD!" : "Copy README MD"}</span>
              </button>
            </div>

            {/* Live 1-Line Website Embed Widget */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
              <div>
                <div className="font-mono text-[11px] font-semibold text-zinc-200">
                  {isZh
                    ? "1 行代码官网 Live Proof 悬浮挂件"
                    : "1-Line Website Live Proof Widget"}
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-zinc-500">
                  &lt;script async src=&quot;.../api/widget/{profile.username}&quot;&gt;&lt;/script&gt;
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopyWidgetSnippet}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 font-mono text-[11px] font-semibold text-cyan-300 hover:bg-cyan-500/20"
              >
                {copiedWidget ? (
                  <Check className="h-3 w-3" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                <span>
                  {copiedWidget
                    ? isZh
                      ? "已复制代码!"
                      : "Copied Script!"
                    : isZh
                      ? "复制挂件代码"
                      : "Copy Embed Script"}
                </span>
              </button>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-semibold text-zinc-200 hover:bg-white/10"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copied ? dict.profile.copied : dict.profile.copyLink}</span>
              </button>

              <a
                href={ogCardUrl}
                download={`${profile.username}-indiehackers-cv.png`}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-semibold text-zinc-200 hover:bg-white/10"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{isZh ? "16:9 横版" : "16:9 PNG"}</span>
              </a>

              <a
                href={`/api/og/${encodeURIComponent(profile.username)}?ratio=3x4&lang=${isZh ? "zh" : "en"}`}
                download={`${profile.username}-vertical-3x4.png`}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{isZh ? "3:4 小红书/即刻竖版" : "3:4 Vertical"}</span>
              </a>

              <button
                type="button"
                onClick={handleShareX}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-400 px-5 text-xs font-bold text-zinc-950 hover:bg-emerald-300"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>{dict.profile.shareOnX}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Direct Business Inquiry Modal (Hire / Acquire / Sponsor / Collab) */}
      {contactModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex min-h-dvh items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          onClick={() => setContactModalOpen(false)}
        >
          <form
            onSubmit={handleSendInquiry}
            className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-3xl border border-white/15 bg-[#0C0C11] p-5 text-white shadow-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold">
                  {isZh
                    ? `联系 ${profile.name}`
                    : `Contact ${profile.name}`}
                </h3>
                <p className="mt-0.5 text-xs text-zinc-400">
                  {isZh
                    ? "合作咨询、远程外包、项目收购或赞助合作"
                    : "Hiring, contract work, acquisition, or sponsorship inquiry"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setContactModalOpen(false)}
                aria-label="Close contact modal"
                className="rounded-xl p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {profile.isCurated && !profile.isClaimed && (
              <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] leading-relaxed text-amber-200">
                {isZh
                  ? "提示：该名人堂主页尚未被本人认领。提交后我们会为您登记意向，并主动联系创作者邀请其认领回复。"
                  : "Note: This curated profile is unclaimed. Submitting will queue your inquiry and trigger a creator claim invitation."}
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-1.5">
              {(
                [
                  ["collab", isZh ? "产品合作" : "Collab"],
                  ["hire", isZh ? "远程 / 外包" : "Hire / Contract"],
                  ["acquire", isZh ? "项目收购" : "Acquire"],
                  ["sponsor", isZh ? "广告赞助" : "Sponsor"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setInqIntent(key)}
                  className={cn(
                    "rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors",
                    inqIntent === key
                      ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                      : "border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={inqName}
                onChange={(e) => setInqName(e.target.value)}
                placeholder={isZh ? "你的称呼 *" : "Your Name *"}
                className="h-10 rounded-xl border border-white/10 bg-black/50 px-3 text-xs text-white placeholder:text-zinc-500 focus:border-emerald-500/50 focus:outline-none"
              />
              <input
                type="email"
                required
                value={inqEmail}
                onChange={(e) => setInqEmail(e.target.value)}
                placeholder={isZh ? "你的邮箱 *" : "Your Email *"}
                className="h-10 rounded-xl border border-white/10 bg-black/50 px-3 text-xs text-white placeholder:text-zinc-500 focus:border-emerald-500/50 focus:outline-none"
              />
            </div>

            <input
              type="text"
              value={inqBudget}
              onChange={(e) => setInqBudget(e.target.value)}
              placeholder={
                isZh
                  ? "预算范围（选填，例如 $2k-$5k）"
                  : "Budget range (optional, e.g. $2k-$5k)"
              }
              className="mt-3 h-10 w-full rounded-xl border border-white/10 bg-black/50 px-3 text-xs text-white placeholder:text-zinc-500 focus:border-emerald-500/50 focus:outline-none"
            />

            <textarea
              rows={4}
              required
              value={inqMessage}
              onChange={(e) => setInqMessage(e.target.value)}
              placeholder={
                isZh
                  ? "简述你的合作需求、时间线或感兴趣的产品..."
                  : "Briefly share what you'd like to collaborate on..."
              }
              className="mt-3 w-full rounded-xl border border-white/10 bg-black/50 p-3 text-xs text-white placeholder:text-zinc-500 focus:border-emerald-500/50 focus:outline-none"
            />

            {inqStatus && (
              <div
                className={cn(
                  "mt-3 rounded-xl px-3.5 py-2.5 text-xs font-medium",
                  inqStatus.type === "ok"
                    ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                    : "border border-red-500/30 bg-red-500/10 text-red-300"
                )}
              >
                {inqStatus.text}
              </div>
            )}

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setContactModalOpen(false)}
                className="h-9 rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-medium text-zinc-300 hover:bg-white/10"
              >
                {isZh ? "关闭" : "Cancel"}
              </button>
              <button
                type="submit"
                disabled={inqSending}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-400 px-4 text-xs font-bold text-zinc-950 hover:bg-emerald-300 disabled:opacity-50"
              >
                {inqSending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                <span>{isZh ? "发送合作意向" : "Send Inquiry"}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
