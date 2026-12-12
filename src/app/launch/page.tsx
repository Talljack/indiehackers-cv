import React, { Suspense } from "react";
import type { Metadata } from "next";
import { LaunchKitClient } from "@/components/LaunchKitClient";

export const metadata: Metadata = {
  title: "Indie Hacker Toolkit · 6-Stage Roadmap, Global Payments, iOS, AI Cost Control & Skills",
  description:
    "All-in-one indie hacker toolkit from Lv.1 beginner to Lv.6 veteran: 6-stage interactive roadmap, Stripe/Creem/Paddle/RevenueCat comparison, iOS indie playbook, AI API cost control, UI libraries, Agent Skills, and 60+ launch directories.",
};

export default function LaunchKitPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-16 text-center font-mono text-xs text-zinc-500">
          Loading Launch Kit...
        </div>
      }
    >
      <LaunchKitClient />
    </Suspense>
  );
}
