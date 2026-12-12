import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { z } from "zod";
import { requireSignedInUser } from "@/lib/auth-guard";
import { getServiceSupabase } from "@/lib/billing";

const bodySchema = z.object({
  apiKey: z.string().trim().min(10),
});

const ZERO_DECIMAL_CURRENCIES = new Set([
  "jpy",
  "krw",
  "vnd",
  "clp",
  "pyg",
  "ugx",
  "bif",
  "djf",
  "gnf",
  "kmf",
  "mga",
  "rwf",
  "xaf",
  "xof",
  "xpf",
]);

const FX_TO_USD: Record<string, number> = {
  usd: 1,
  eur: 1.08,
  gbp: 1.27,
  cad: 0.72,
  aud: 0.65,
  sgd: 0.74,
  hkd: 0.128,
  cny: 0.138,
  jpy: 0.0065,
  krw: 0.00072,
  inr: 0.012,
  chf: 1.13,
  nzd: 0.6,
};

export async function POST(req: NextRequest) {
  const auth = await requireSignedInUser("Please sign in to verify revenue.");
  if (!auth.ok) return auth.response;

  try {
    const json = await req.json();
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide a valid live Stripe Restricted Key." },
        { status: 400 }
      );
    }

    const { apiKey } = parsed.data;
    if (!apiKey.startsWith("rk_live_")) {
      return NextResponse.json(
        {
          error:
            "For verified revenue accuracy and security, only live read-only Restricted Keys (rk_live_...) are accepted. Test keys (rk_test_) cannot be used for public verification.",
        },
        { status: 400 }
      );
    }

    const stripe = new Stripe(apiKey);
    let mrrUsd = 0;
    let activeSubscriptions = 0;
    let hasMore = true;
    let startingAfter: string | undefined;
    let pageCount = 0;

    while (hasMore && pageCount < 5) {
      const subs = await stripe.subscriptions.list({
        status: "active",
        limit: 100,
        starting_after: startingAfter,
      });

      for (const sub of subs.data) {
        activeSubscriptions += 1;
        for (const item of sub.items.data) {
          const unitAmount = item.price.unit_amount ?? 0;
          const currency = (item.price.currency || "usd").toLowerCase();
          const divisor = ZERO_DECIMAL_CURRENCIES.has(currency) ? 1 : 100;
          const fx = FX_TO_USD[currency] ?? 1;
          const qty = item.quantity ?? 1;
          const interval = item.price.recurring?.interval;
          const intervalCount = item.price.recurring?.interval_count ?? 1;
          const amountUsd = (unitAmount / divisor) * qty * fx;

          if (interval === "month") {
            mrrUsd += amountUsd / intervalCount;
          } else if (interval === "year") {
            mrrUsd += amountUsd / (12 * intervalCount);
          } else if (interval === "week") {
            mrrUsd += (amountUsd * 4.333) / intervalCount;
          } else if (interval === "day") {
            mrrUsd += (amountUsd * 30) / intervalCount;
          }
        }
      }

      hasMore = subs.has_more;
      startingAfter = subs.data[subs.data.length - 1]?.id;
      pageCount += 1;
    }

    const verifiedMrr = Math.round(mrrUsd);

    // Persist verified revenue server-side via service role
    const admin = getServiceSupabase();
    if (admin) {
      await admin
        .from("profiles")
        .update({
          revenue_source: "stripe_verified",
          total_mrr: verifiedMrr,
        })
        .eq("user_id", auth.userId);
    }

    return NextResponse.json({
      verified: true,
      mrr: verifiedMrr,
      activeSubscriptions,
      mode: "live",
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to verify Stripe key.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
