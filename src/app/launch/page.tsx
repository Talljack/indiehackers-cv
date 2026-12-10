import React, { Suspense } from "react";
import type { Metadata } from "next";
import { LaunchKitClient } from "@/components/LaunchKitClient";

export const metadata: Metadata = {
  title: "Indie Launch Kit · 60+ High-DR Directories & 6-Platform AI Copy",
  description:
    "Submit your indie SaaS or AI tool to 60+ high-DR global & Chinese directories, generate native launch posts for Product Hunt, Show HN, V2EX, Reddit & X, and export 1270×760 PH gallery cards.",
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
