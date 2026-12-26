import React from "react";
import type { Metadata } from "next";
import { LaunchKitClient } from "@/components/LaunchKitClient";
import { getViewerPlan } from "@/lib/stories";

export const metadata: Metadata = {
  title: "Indie Hacker Toolkit · 6-Stage Roadmap, Global Payments, iOS, AI Cost Control & Skills",
  description:
    "All-in-one indie hacker toolkit from Lv.1 beginner to Lv.6 veteran: 6-stage interactive roadmap, Stripe/Creem/Paddle/RevenueCat comparison, iOS indie playbook, AI API cost control, UI libraries, Agent Skills, and 60+ launch directories.",
  alternates: {
    canonical: "/launch",
    languages: {
      en: "/launch",
      "zh-CN": "/launch?lang=zh",
      "x-default": "/launch",
    },
  },
};

export default async function LaunchKitPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [viewerPlan, params] = await Promise.all([
    getViewerPlan(),
    searchParams,
  ]);
  const isPro = viewerPlan === "pro" || viewerPlan === "lifetime";
  const pick = (v: string | string[] | undefined) =>
    Array.isArray(v) ? v[0] ?? null : v ?? null;

  return (
    <LaunchKitClient
      isPro={isPro}
      initialTab={pick(params.tab)}
      initialUrl={pick(params.url)}
    />
  );
}
