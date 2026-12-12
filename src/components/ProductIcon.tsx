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
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(
      host
    )}&sz=128`;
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

  const primarySrc = useMemo(() => {
    if (isImageUrl(icon)) return icon!.trim();
    return null;
  }, [icon]);

  const siteFavicon = useMemo(() => getSiteFavicon(url), [url]);

  const sizeClasses = {
    xs: "h-4 w-4 rounded-[4px] text-xs",
    sm: "h-5 w-5 rounded-md text-sm",
    md: "h-11 w-11 rounded-xl text-xl",
    lg: "h-16 w-16 rounded-2xl text-3xl",
  }[size];

  const primaryFailed = primarySrc ? failedUrls.includes(primarySrc) : false;
  const faviconFailed = siteFavicon ? failedUrls.includes(siteFavicon) : false;

  const imgSrc =
    primarySrc && !primaryFailed
      ? primarySrc
      : siteFavicon && !faviconFailed
        ? siteFavicon
        : null;

  const isAutoFavicon = Boolean(imgSrc && imgSrc === siteFavicon && imgSrc !== primarySrc);

  if (imgSrc) {
    return (
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center overflow-hidden",
          sizeClasses,
          className
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imgSrc}
          alt={name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onLoad={(e) => {
            // Google s2 returns a 16x16 generic globe when a domain has no real favicon;
            // fall back cleanly to the curated emoji instead of showing a blurry globe.
            if (isAutoFavicon && e.currentTarget.naturalWidth <= 16) {
              setFailedUrls((prev) =>
                prev.includes(imgSrc) ? prev : [...prev, imgSrc]
              );
            }
          }}
          onError={() => {
            setFailedUrls((prev) =>
              prev.includes(imgSrc) ? prev : [...prev, imgSrc]
            );
          }}
          className={cn(
            "h-full w-full",
            isAutoFavicon ? "object-contain p-1.5" : "object-cover"
          )}
        />
      </span>
    );
  }

  const fallbackText =
    icon && !isImageUrl(icon)
      ? icon
      : name.trim().slice(0, 1).toUpperCase() || "🚀";

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center",
        sizeClasses,
        className
      )}
    >
      {fallbackText}
    </span>
  );
}
