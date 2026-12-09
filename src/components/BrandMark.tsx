import React from "react";
import { cn } from "@/lib/utils";

export function BrandMark({
  className,
  size = 28,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={cn("shrink-0", className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="ihcv-bg"
          x1="6"
          y1="4"
          x2="58"
          y2="60"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#14181C" />
          <stop offset="55%" stopColor="#090B0E" />
          <stop offset="100%" stopColor="#050608" />
        </linearGradient>
        <linearGradient
          id="ihcv-rim"
          x1="8"
          y1="4"
          x2="56"
          y2="60"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#34D399" stopOpacity="0.8" />
          <stop offset="50%" stopColor="#10B981" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#06B6D4" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient
          id="ihcv-line"
          x1="16"
          y1="36"
          x2="48"
          y2="46"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#6EE7B7" />
          <stop offset="55%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#22D3EE" />
        </linearGradient>
      </defs>

      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="16"
        fill="url(#ihcv-bg)"
        stroke="url(#ihcv-rim)"
        strokeWidth="2.2"
      />
      <rect
        x="12"
        y="12"
        width="18"
        height="18"
        rx="5"
        fill="#10B981"
        fillOpacity="0.16"
        stroke="#34D399"
        strokeOpacity="0.4"
        strokeWidth="1.25"
      />
      <rect
        x="34"
        y="12"
        width="18"
        height="18"
        rx="5"
        fill="#FFFFFF"
        fillOpacity="0.05"
        stroke="#FFFFFF"
        strokeOpacity="0.14"
        strokeWidth="1.25"
      />
      <rect
        x="12"
        y="34"
        width="40"
        height="18"
        rx="5"
        fill="#FFFFFF"
        fillOpacity="0.05"
        stroke="#FFFFFF"
        strokeOpacity="0.14"
        strokeWidth="1.25"
      />
      <path
        d="M18.5 17.5L22.5 21L18.5 24.5"
        stroke="#6EE7B7"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="43" cy="21" r="4" fill="#34D399" />
      <circle cx="43" cy="21" r="7" fill="#34D399" fillOpacity="0.22" />
      <path
        d="M18 46L25 43L31 44.5L39 39L46 37.5"
        stroke="url(#ihcv-line)"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="46" cy="37.5" r="2.2" fill="#6EE7B7" />
    </svg>
  );
}
