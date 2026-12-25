"use client";

import React, { useMemo, useState } from "react";
import { cn } from "@/lib/utils";

function isImageUrl(value?: string | null): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  return /^https?:\/\//i.test(trimmed) || trimmed.startsWith("/");
}

const SKIP_FAVICON_HOSTS = [
  "apple.com",
  "github.com",
  "x.com",
  "twitter.com",
  "huggingface.co",
  "news.ycombinator.com",
  "reddit.com",
];

function getSiteFavicon(url?: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    if (!host.includes(".")) return null;
    if (SKIP_FAVICON_HOSTS.some((h) => host === h || host.endsWith(`.${h}`))) {
      return null;
    }
    return `/api/favicon?domain=${encodeURIComponent(host)}`;
  } catch {
    return null;
  }
}

export function ProductIcon({
  icon,
  name,
  url,
  size = "md",
  className,
}: {
  icon?: string | null;
  name: string;
  url?: string;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}) {
  const [failedUrls, setFailedUrls] = useState<string[]>([]);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);

  const primarySrc = useMemo(() => {
    if (isImageUrl(icon)) return icon!.trim();
    return null;
  }, [icon]);

  const siteFavicon = useMemo(() => getSiteFavicon(url), [url]);

  const sizeClasses = {
    xs: "h-4 w-4 rounded-[4px] text-[10px]",
    sm: "h-5 w-5 rounded-md text-xs",
    md: "h-11 w-11 rounded-xl text-xl",
    lg: "h-16 w-16 rounded-2xl text-3xl",
  }[size];

  const faviconPadClass =
    size === "xs" || size === "sm" ? "p-0.5" : "p-1.5";

  const primaryFailed = primarySrc ? failedUrls.includes(primarySrc) : false;
  const faviconFailed = siteFavicon ? failedUrls.includes(siteFavicon) : false;

  const imgSrc =
    primarySrc && !primaryFailed
      ? primarySrc
      : siteFavicon && !faviconFailed
        ? siteFavicon
        : null;

  const isAutoFavicon = Boolean(imgSrc && imgSrc === siteFavicon && imgSrc !== primarySrc);

  const markFailed = (src: string) => {
    setFailedUrls((prev) => (prev.includes(src) ? prev : [...prev, src]));
  };

  const isLetterFallback = !icon || isImageUrl(icon);
  const fallbackText = !isLetterFallback
    ? icon!
    : name.trim().slice(0, 1).toUpperCase() || "🚀";

  const isReady = Boolean(imgSrc && loadedSrc === imgSrc);

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden",
        !isReady &&
          isLetterFallback &&
          "bg-zinc-100 font-mono font-bold text-zinc-700 dark:bg-white/[0.08] dark:text-zinc-200",
        sizeClasses,
        className
      )}
    >
      {!isReady && <span aria-hidden="true">{fallbackText}</span>}
      {imgSrc && (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          ref={(el) => {
            if (!el || !el.complete) return;
            if (
              el.naturalWidth === 0 ||
              (isAutoFavicon && el.naturalWidth <= 16)
            ) {
              markFailed(imgSrc);
            } else if (loadedSrc !== imgSrc) {
              setLoadedSrc(imgSrc);
            }
          }}
          src={imgSrc}
          alt=""
          aria-hidden="true"
          loading="lazy"
          referrerPolicy="no-referrer"
          onLoad={(e) => {
            // Google s2 returns a 16x16 generic globe when a domain has no real favicon;
            // fall back cleanly to the curated emoji/monogram instead of a blurry globe.
            if (
              e.currentTarget.naturalWidth === 0 ||
              (isAutoFavicon && e.currentTarget.naturalWidth <= 16)
            ) {
              markFailed(imgSrc);
            } else {
              setLoadedSrc(imgSrc);
            }
          }}
          onError={() => {
            markFailed(imgSrc);
          }}
          className={cn(
            "h-full w-full transition-opacity duration-150",
            isAutoFavicon ? `object-contain ${faviconPadClass}` : "object-cover",
            isReady ? "opacity-100" : "pointer-events-none absolute inset-0 opacity-0"
          )}
        />
      )}
    </span>
  );
}
