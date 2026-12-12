"use client";

import React, { useMemo, useState } from "react";
import { cn } from "@/lib/utils";

function isImageUrl(value?: string | null): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  return /^https?:\/\//i.test(trimmed) || trimmed.startsWith("/");
}

function getFallbackFavicon(url?: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (
      parsed.hostname.includes("apple.com") ||
      parsed.hostname.includes("github.com")
    ) {
      return null;
    }
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(
      parsed.hostname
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

  const fallbackFavicon = useMemo(() => getFallbackFavicon(url), [url]);

  const sizeClasses = {
    xs: "h-4 w-4 rounded-[4px] text-xs",
    sm: "h-5 w-5 rounded-md text-sm",
    md: "h-11 w-11 rounded-xl text-xl",
    lg: "h-16 w-16 rounded-2xl text-3xl",
  }[size];

  const primaryFailed = primarySrc ? failedUrls.includes(primarySrc) : false;
  const faviconFailed = fallbackFavicon
    ? failedUrls.includes(fallbackFavicon)
    : false;

  const imgSrc =
    primarySrc && !primaryFailed
      ? primarySrc
      : primaryFailed && fallbackFavicon && !faviconFailed
        ? fallbackFavicon
        : null;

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
          onError={() => {
            setFailedUrls((prev) =>
              prev.includes(imgSrc) ? prev : [...prev, imgSrc]
            );
          }}
          className="h-full w-full object-cover"
        />
      </span>
    );
  }

  const fallbackText =
    icon && !isImageUrl(icon)
      ? icon
      : (name.trim().slice(0, 1).toUpperCase() || "🚀");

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
