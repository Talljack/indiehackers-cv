import React, { Suspense } from "react";
import type { Metadata } from "next";
import { DashboardClient } from "@/components/DashboardClient";

export const metadata: Metadata = {
  title: "Maker Studio",
  description:
    "Claim your indiehackers.cv short link, verify Stripe MRR & GitHub stats, and generate your X share card.",
};

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-16 text-sm text-zinc-500">
          Loading Maker Studio...
        </div>
      }
    >
      <DashboardClient />
    </Suspense>
  );
}
