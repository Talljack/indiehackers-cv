"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Check,
  Copy,
  ExternalLink,
  GitCommitHorizontal,
  Globe,
  Lock,
  MapPin,
  Sparkles,
} from "lucide-react";
import type { MakerPlatform, MakerProfile } from "@/types/profile";
import { ProductIcon } from "@/components/ProductIcon";
import { cn, formatMrr } from "@/lib/utils";

interface LiveCardPreviewProps {
  profile: MakerProfile;
  isZh: boolean;
  privateMode: boolean;
  shipModeEnabled: boolean;
  activePlatforms?: MakerPlatform[];
  showGithubHeatmap?: boolean;
  isDirty: boolean;
}

export function LiveCardPreview({
  profile,
  isZh,
  privateMode,
  shipModeEnabled,
  activePlatforms,
  showGithubHeatmap = true,
  isDirty,
}: LiveCardPreviewProps) {
  const [copied, setCopied] = useState(false);

  const theme = profile.theme || "terminal";
  const isDark = theme === "terminal";
  const isPaper = theme === "paper";

  const surfaceClass = isDark
    ? "border-white/[0.1] bg-[#0B0B10] text-zinc-100"
    : isPaper
      ? "border-amber-900/15 bg-[#FBF8F1] text-stone-900"
      : "border-zinc-200 bg-white text-zinc-900";

  const subCardClass = isDark
    ? "border-white/[0.08] bg-white/[0.03]"
    : isPaper
      ? "border-amber-900/10 bg-amber-950/[0.03]"
      : "border-zinc-200/80 bg-zinc-50";

  const mutedClass = isDark
    ? "text-zinc-400"
    : isPaper
      ? "text-stone-500"
      : "text-zinc-500";

  const tagline = isZh
    ? profile.tagline.zh || profile.tagline.en
    : profile.tagline.en || profile.tagline.zh;
  const bio = isZh
    ? profile.bio.zh || profile.bio.en
    : profile.bio.en || profile.bio.zh;

  const visibleProducts = profile.products.filter((p) => !p.hidden).slice(0, 4);
  const shareUrl = `https://indiehackers.cv/${profile.username}`;

  return (
    <aside className="xl:sticky xl:top-20 xl:self-start">
      <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
          <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
          <span>{isZh ? "实时名片预览" : "Live Card Preview"}</span>
          {isDirty && (
            <span className="rounded-full bg-amber-400/15 px-1.5 py-0.5 text-[9.5px] font-bold text-amber-300">
              {isZh ? "草稿" : "Draft"}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard?.writeText(shareUrl);
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            }}
            aria-label={isZh ? "复制主页链接" : "Copy profile URL"}
            title={isZh ? "复制主页链接" : "Copy profile URL"}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
          <Link
            href={`/${profile.username}`}
            target="_blank"
            aria-label={isZh ? "打开完整主页" : "Open full page"}
            title={isZh ? "新标签打开完整主页" : "Open full page"}
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2 text-[11px] font-medium text-zinc-300 transition-colors hover:border-emerald-500/40 hover:text-white"
          >
            <span>{isZh ? "完整页" : "Full"}</span>
            <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* Live Bento Card Mockup */}
      <div
        className={cn(
          "overflow-hidden rounded-3xl border p-5 shadow-2xl transition-colors",
          surfaceClass
        )}
      >
        {/* Browser-style URL pill */}
        <div className="mb-4 flex items-center justify-between gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 truncate rounded-full border px-2.5 py-0.5 font-mono text-[10px]",
              subCardClass,
              mutedClass
            )}
          >
            {privateMode ? (
              <Lock className="h-2.5 w-2.5 shrink-0 text-amber-400" />
            ) : (
              <Globe className="h-2.5 w-2.5 shrink-0 text-emerald-400" />
            )}
            <span className="truncate">indiehackers.cv/{profile.username || "yourname"}</span>
          </span>
          <span className="shrink-0 font-mono text-[9.5px] uppercase tracking-wider text-zinc-500">
            {theme}
          </span>
        </div>

        {/* Identity Row */}
        <div className="flex items-start gap-3.5">
          {profile.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.avatarUrl}
              alt={profile.name}
              className="h-12 w-12 shrink-0 rounded-2xl border border-white/10 object-cover"
            />
          ) : (
            <div
              className={cn(
                "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-sm font-bold text-white",
                profile.avatarGradient || "from-emerald-400 to-cyan-500"
              )}
            >
              {profile.avatarInitials || (profile.name || "IH").slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h3 className="truncate text-base font-bold">
                {profile.name || (isZh ? "你的名字" : "Your Name")}
              </h3>
              {profile.revenueSource !== "public_reported" && (
                <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-400" />
              )}
            </div>
            {profile.location && (
              <div className={cn("mt-0.5 flex items-center gap-1 text-[11px]", mutedClass)}>
                <MapPin className="h-3 w-3 shrink-0" />
                <span className="truncate">{profile.location}</span>
              </div>
            )}
          </div>
        </div>

        {tagline && (
          <p className="mt-3 text-xs font-semibold leading-snug">{tagline}</p>
        )}
        {bio && (
          <p className={cn("mt-1.5 line-clamp-3 text-[11px] leading-relaxed", mutedClass)}>
            {bio}
          </p>
        )}

        {/* Dynamic Platform Pills driven by activePlatforms */}
        {(() => {
          const active =
            activePlatforms && activePlatforms.length > 0
              ? activePlatforms
              : ([
                  profile.xHandle ? "x" : null,
                  profile.producthuntHandle ? "producthunt" : null,
                  profile.linkedinHandle ? "linkedin" : null,
                  profile.githubHandle ? "github" : null,
                  profile.appstoreUrl ? "appstore" : null,
                  profile.jikeUrl ? "jike" : null,
                  profile.xiaohongshuUrl ? "xiaohongshu" : null,
                  profile.youtubeUrl ? "youtube" : null,
                ].filter(Boolean) as MakerPlatform[]);
          if (active.length === 0) return null;
          const isBili = /bilibili\.com/i.test(profile.youtubeUrl || "");
          return (
            <div className="mt-3 flex flex-wrap gap-1.5 font-mono text-[10px]">
              {active.includes("x") && (
                <span className={cn("rounded-lg border px-2 py-0.5", subCardClass, mutedClass)}>
                  𝕏 @{profile.xHandle || "yourhandle"}
                </span>
              )}
              {active.includes("producthunt") && (
                <span className={cn("rounded-lg border px-2 py-0.5", subCardClass, "text-orange-400")}>
                  P @{profile.producthuntHandle || "maker"}
                </span>
              )}
              {active.includes("linkedin") && (
                <span className={cn("rounded-lg border px-2 py-0.5", subCardClass, "text-sky-400")}>
                  in/{profile.linkedinHandle || "your-name"}
                </span>
              )}
              {active.includes("github") && (
                <span className={cn("rounded-lg border px-2 py-0.5", subCardClass, "text-emerald-400")}>
                  GH/{profile.githubHandle || "username"}
                </span>
              )}
              {active.includes("appstore") && (
                <span className={cn("rounded-lg border px-2 py-0.5", subCardClass, "text-blue-400")}>
                  App Store
                </span>
              )}
              {active.includes("jike") && (
                <span className={cn("rounded-lg border px-2 py-0.5", subCardClass, "text-yellow-400")}>
                  {isZh ? "即刻" : "Jike"}
                </span>
              )}
              {active.includes("xiaohongshu") && (
                <span className={cn("rounded-lg border px-2 py-0.5", subCardClass, "text-rose-400")}>
                  {isZh ? "小红书" : "RedNote"}
                </span>
              )}
              {active.includes("youtube") && (
                <span
                  className={cn(
                    "rounded-lg border px-2 py-0.5",
                    subCardClass,
                    isBili ? "text-pink-400" : "text-red-400"
                  )}
                >
                  {isBili ? "B站" : "▶ YT"}
                </span>
              )}
            </div>
          );
        })()}

        {/* Revenue or $0 Proof-of-Work strip */}
        <div
          className={cn(
            "mt-4 flex items-center justify-between rounded-2xl border px-3.5 py-2.5",
            subCardClass
          )}
        >
          {shipModeEnabled || profile.totalMrr <= 0 ? (
            <>
              <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                <GitCommitHorizontal className="h-3.5 w-3.5 text-emerald-400" />
                <span>{isZh ? "交付活跃度" : "Proof of Work"}</span>
              </div>
              <span className="font-mono text-xs font-bold text-emerald-400">
                {showGithubHeatmap && profile.githubStats.contributionsLastYear > 0
                  ? `${profile.githubStats.contributionsLastYear.toLocaleString("en-US")} commits`
                  : `${visibleProducts.length} ${isZh ? "作品" : "shipped"}`}
              </span>
            </>
          ) : (
            <>
              <span className={cn("font-mono text-[10px] uppercase", mutedClass)}>
                MRR
              </span>
              <span className="font-mono text-sm font-black text-emerald-400">
                {formatMrr(profile.totalMrr)}/mo
              </span>
            </>
          )}
        </div>

        {/* Shipped Products Preview */}
        {visibleProducts.length > 0 && (
          <div className="mt-3.5 space-y-2">
            <div className={cn("font-mono text-[10px] font-semibold uppercase tracking-wider", mutedClass)}>
              {isZh ? `作品 (${profile.products.filter((p) => !p.hidden).length})` : `Products (${profile.products.filter((p) => !p.hidden).length})`}
            </div>
            {visibleProducts.map((p) => (
              <div
                key={p.id}
                className={cn(
                  "flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2",
                  subCardClass
                )}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <ProductIcon icon={p.icon} name={p.name} size="sm" />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold">{p.name}</div>
                    <div className={cn("truncate text-[10px]", mutedClass)}>
                      {isZh ? p.tagline.zh || p.tagline.en : p.tagline.en || p.tagline.zh}
                    </div>
                  </div>
                </div>
                {p.mrr > 0 && !shipModeEnabled && (
                  <span className="shrink-0 font-mono text-[10px] font-bold text-emerald-400">
                    {formatMrr(p.mrr)}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Tech stack pills */}
        {profile.techStack.length > 0 && (
          <div className="mt-3.5 flex flex-wrap gap-1">
            {profile.techStack.slice(0, 6).map((t) => (
              <span
                key={t}
                className={cn(
                  "rounded-md border px-2 py-0.5 font-mono text-[10px]",
                  subCardClass,
                  mutedClass
                )}
              >
                {t}
              </span>
            ))}
          </div>
        )}

        {/* Branding footer (reflects hideBranding Pro toggle live!) */}
        {!profile.hideBranding && (
          <div className={cn("mt-4 border-t border-current/10 pt-2.5 text-center font-mono text-[9.5px]", mutedClass)}>
            Powered by indiehackers.cv
          </div>
        )}
      </div>
    </aside>
  );
}
