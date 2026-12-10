import React, { Suspense } from "react";
import type { Metadata } from "next";
import { getActiveSponsorSlots } from "@/lib/profiles";
import { SponsorBookingClient } from "@/components/SponsorBookingClient";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Sponsor & Featured Indie Slots",
  description:
    "Book a self-serve Featured Indie Slot on indiehackers.cv homepage & Daily Indie Radar. Instant activation + DoFollow SEO backlink.",
};

export default async function SponsorPage() {
  const activeSlots = await getActiveSponsorSlots();
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-16 text-center font-mono text-xs text-zinc-500">
          Loading sponsor slots...
        </div>
      }
    >
      <SponsorBookingClient activeSlots={activeSlots} />
    </Suspense>
  );
}
