"use client";

import { ArrowUpRight, Award, CheckCircle2, Link2 } from "lucide-react";
import type { LaunchTrophy, LaunchTrophyPlatform } from "@/types/profile";
import { cn } from "@/lib/utils";

interface LaunchTrophiesWallProps {
  trophies: LaunchTrophy[];
  isZh: boolean;
  isDark: boolean;
  cardClass: string;
  mutedText: string;
}

const PLATFORM_STYLE: Record<
  LaunchTrophyPlatform,
  {
    label: string;
    glyph: string;
    darkPill: string;
    lightPill: string;
    metricColorDark: string;
    metricColorLight: string;
    hoverBorder: string;
  }
> = {
  appstore: {
    label: "App Store",
    glyph: "",
    darkPill: "border-sky-500/30 bg-sky-500/10 text-sky-300",
    lightPill: "border-sky-200 bg-sky-50 text-sky-700",
    metricColorDark: "text-sky-300",
    metricColorLight: "text-sky-700",
    hoverBorder: "hover:border-sky-500/45",
  },
  producthunt: {
    label: "Product Hunt",
    glyph: "P",
    darkPill: "border-orange-500/30 bg-orange-500/10 text-orange-300",
    lightPill: "border-orange-200 bg-orange-50 text-orange-700",
    metricColorDark: "text-orange-300",
    metricColorLight: "text-orange-700",
    hoverBorder: "hover:border-orange-500/45",
  },
  hackernews: {
    label: "Hacker News",
    glyph: "Y",
    darkPill: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    lightPill: "border-amber-200 bg-amber-50 text-amber-700",
    metricColorDark: "text-amber-300",
    metricColorLight: "text-amber-700",
    hoverBorder: "hover:border-amber-500/45",
  },
  reddit: {
    label: "Reddit",
    glyph: "r/",
    darkPill: "border-rose-500/30 bg-rose-500/10 text-rose-300",
    lightPill: "border-rose-200 bg-rose-50 text-rose-700",
    metricColorDark: "text-rose-300",
    metricColorLight: "text-rose-700",
    hoverBorder: "hover:border-rose-500/45",
  },
  v2ex: {
    label: "V2EX",
    glyph: "V",
    darkPill: "border-zinc-500/30 bg-zinc-500/10 text-zinc-300",
    lightPill: "border-zinc-300 bg-zinc-100 text-zinc-700",
    metricColorDark: "text-zinc-200",
    metricColorLight: "text-zinc-800",
    hoverBorder: "hover:border-zinc-400/50",
  },
  x: {
    label: "X",
    glyph: "𝕏",
    darkPill: "border-white/15 bg-white/[0.06] text-zinc-200",
    lightPill: "border-zinc-300 bg-zinc-100 text-zinc-800",
    metricColorDark: "text-zinc-200",
    metricColorLight: "text-zinc-900",
    hoverBorder: "hover:border-white/30",
  },
};

export function LaunchTrophiesWall({
  trophies,
  isZh,
  isDark,
  cardClass,
  mutedText,
}: LaunchTrophiesWallProps) {
  if (!trophies || trophies.length === 0) return null;

  const apiVerifiedCount = trophies.filter(
    (t) => t.verificationLevel === "api_verified"
  ).length;

  return (
    <div
      className={cn(
        "rounded-3xl border p-6 backdrop-blur-md md:col-span-12",
        cardClass
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Award className="h-4 w-4 text-amber-400" />
          <h2 className="font-mono text-xs font-bold uppercase tracking-widest">
            {isZh ? "发布与推广战绩墙" : "Launch & Distribution Trophies"} ({trophies.length})
          </h2>
          {apiVerifiedCount > 0 && (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold",
                isDark ? "text-emerald-400" : "text-emerald-700"
              )}
            >
              <CheckCircle2 className="h-3 w-3" />
              {isZh
                ? `${apiVerifiedCount} 项官方 API 验真`
                : `${apiVerifiedCount} API Verified`}
            </span>
          )}
        </div>
        <span className={cn("font-mono text-[11px]", mutedText)}>
          {isZh ? "点击卡片直达原帖验真" : "Click any trophy to verify source"}
        </span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {trophies.map((trophy) => {
          const st = PLATFORM_STYLE[trophy.platform] ?? PLATFORM_STYLE.x;
          const isApi = trophy.verificationLevel === "api_verified";
          return (
            <a
              key={trophy.id}
              href={trophy.url}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                "group flex flex-col justify-between rounded-2xl border p-4 transition-all",
                isDark
                  ? "border-white/[0.08] bg-white/[0.025]"
                  : "border-zinc-200/80 bg-zinc-50/70",
                st.hoverBorder
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold",
                        isDark ? st.darkPill : st.lightPill
                      )}
                    >
                      <span>{st.glyph}</span>
                      <span>{st.label}</span>
                    </span>
                    {isApi ? (
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold",
                          isDark ? "text-emerald-400" : "text-emerald-700"
                        )}
                      >
                        <CheckCircle2 className="h-2.5 w-2.5" />
                        VERIFIED
                      </span>
                    ) : (
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 font-mono text-[10px] font-medium",
                          isDark
                            ? "border-white/10 bg-white/[0.04] text-zinc-400"
                            : "border-zinc-200 bg-white text-zinc-500"
                        )}
                      >
                        <Link2 className="h-2.5 w-2.5" />
                        LINK
                      </span>
                    )}
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-zinc-500 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-emerald-500" />
                </div>

                <p className="mt-2.5 line-clamp-2 text-sm font-semibold leading-snug">
                  {trophy.title}
                </p>
              </div>

              <div
                className={cn(
                  "mt-3 flex items-baseline justify-between gap-2 border-t pt-2.5",
                  isDark ? "border-white/[0.06]" : "border-zinc-200/80"
                )}
              >
                <span
                  className={cn(
                    "font-mono text-xs font-bold",
                    isDark ? st.metricColorDark : st.metricColorLight
                  )}
                >
                  {trophy.metricPrimary}
                </span>
                {trophy.metricSecondary && (
                  <span className={cn("truncate font-mono text-[10px]", mutedText)}>
                    {trophy.metricSecondary}
                  </span>
                )}
              </div>
            </a>
          );
        })}
      </div>
    </div>
  );
}
