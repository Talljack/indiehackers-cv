"use client";

import { track } from "@vercel/analytics";

export type FunnelEventName =
  | "roast_started"
  | "roast_completed"
  | "copy_generated"
  | "pricing_viewed"
  | "checkout_started"
  | "newsletter_subscribed"
  | "cv_saved"
  | "pro_hero_code_copied"
  | "pro_hero_code_gated";

export function trackFunnelEvent(
  name: FunnelEventName,
  props?: Record<string, string | number | boolean>
) {
  if (typeof window === "undefined") return;
  try {
    track(name, props);
  } catch {
    // non-blocking analytics
  }
}
