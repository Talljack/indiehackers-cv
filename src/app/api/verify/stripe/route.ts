import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { z } from "zod";
import { requireSignedInUser } from "@/lib/auth-guard";
import { getServiceSupabase } from "@/lib/billing";
import {
  mergeVerifiedProfileMeta,
  saveEncryptedStripeKey,
} from "@/lib/app-store";

const bodySchema = z.object({
  apiKey: z.string().trim().min(10),
  saveForAutoSync: z.boolean().optional(),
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

function amountToUsd(amount: number, currency: string): number {
  const c = (currency || "usd").toLowerCase();
  const divisor = ZERO_DECIMAL_CURRENCIES.has(c) ? 1 : 100;
  const fx = FX_TO_USD[c] ?? 1;
  return (amount / divisor) * fx;
}

export async function fetchLiveStripeMetrics(apiKey: string) {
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
        const qty = item.quantity ?? 1;
        const interval = item.price.recurring?.interval;
        const intervalCount = item.price.recurring?.interval_count ?? 1;
        const totalUsd = amountToUsd(unitAmount, currency) * qty;

        if (interval === "month") {
          mrrUsd += totalUsd / intervalCount;
        } else if (interval === "year") {
          mrrUsd += totalUsd / (12 * intervalCount);
        } else if (interval === "week") {
          mrrUsd += (totalUsd * 4.333) / intervalCount;
        } else if (interval === "day") {
          mrrUsd += (totalUsd * 30) / intervalCount;
        }
      }
    }

    hasMore = subs.has_more;
    startingAfter = subs.data[subs.data.length - 1]?.id;
    pageCount += 1;
  }

  const verifiedMrr = Math.round(mrrUsd);

  // Pull real 6-month paid invoices for authentic revenue history (gracefully degrades if restricted key lacks invoice read permission)
  const now = new Date();
  const monthBuckets: { key: string; label: string; total: number }[] = [];
  const monthNames = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    monthBuckets.push({
      key,
      label: monthNames[d.getUTCMonth()],
      total: 0,
    });
  }

  let hasInvoiceHistory = false;
  try {
    const sixMonthsAgoSec = Math.floor(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1) / 1000
    );
    let invHasMore = true;
    let invAfter: string | undefined;
    let invPages = 0;

    while (invHasMore && invPages < 4) {
      const invoices = await stripe.invoices.list({
        status: "paid",
        created: { gte: sixMonthsAgoSec },
        limit: 100,
        starting_after: invAfter,
      });

      for (const inv of invoices.data) {
        if (!inv.amount_paid || inv.amount_paid <= 0) continue;
        hasInvoiceHistory = true;
        const dt = new Date((inv.created || 0) * 1000);
        const key = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}`;
        const bucket = monthBuckets.find((b) => b.key === key);
        if (bucket) {
          bucket.total += amountToUsd(inv.amount_paid, inv.currency || "usd");
        }
      }

      invHasMore = invoices.has_more;
      invAfter = invoices.data[invoices.data.length - 1]?.id;
      invPages += 1;
    }
  } catch {
    // Restricted key may only allow subscriptions:read; keep current verified point honestly
  }

  const mrrHistory = hasInvoiceHistory
    ? monthBuckets.map((b, idx) => ({
        month: b.label,
        mrr:
          idx === monthBuckets.length - 1
            ? Math.max(Math.round(b.total), verifiedMrr)
            : Math.round(b.total),
      }))
    : [
        {
          month: monthBuckets[monthBuckets.length - 1].label,
          mrr: verifiedMrr,
        },
      ];

  return {
    mrr: verifiedMrr,
    activeSubscriptions,
    mrrHistory,
    hasInvoiceHistory,
  };
}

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

    const { apiKey, saveForAutoSync } = parsed.data;
    if (!apiKey.startsWith("rk_live_")) {
      return NextResponse.json(
        {
          error:
            "For verified revenue accuracy and security, only live read-only Restricted Keys (rk_live_...) are accepted. Test keys (rk_test_) cannot be used for public verification.",
        },
        { status: 400 }
      );
    }

    const metrics = await fetchLiveStripeMetrics(apiKey);
    const verifiedAt = new Date().toISOString();

    let autoSyncSaved = false;
    const admin = getServiceSupabase();
    if (admin) {
      const { data: prof } = await admin
        .from("profiles")
        .select("username, plan")
        .eq("user_id", auth.userId)
        .maybeSingle();

      await admin
        .from("profiles")
        .update({
          revenue_source: "stripe_verified",
          total_mrr: metrics.mrr,
        })
        .eq("user_id", auth.userId);

      const isPro = prof?.plan === "pro" || prof?.plan === "lifetime";
      if (saveForAutoSync && isPro && prof?.username) {
        autoSyncSaved = await saveEncryptedStripeKey(
          auth.userId,
          prof.username,
          apiKey
        );
      }

      if (prof?.username) {
        await mergeVerifiedProfileMeta(prof.username, {
          verifiedAt,
          source: "stripe_verified",
          mrrHistory: metrics.mrrHistory,
          ...(autoSyncSaved ? { autoSyncEnabled: true } : {}),
        });
      }
    }

    return NextResponse.json({
      verified: true,
      mrr: metrics.mrr,
      activeSubscriptions: metrics.activeSubscriptions,
      mrrHistory: metrics.mrrHistory,
      hasInvoiceHistory: metrics.hasInvoiceHistory,
      verifiedAt,
      autoSyncSaved,
      mode: "live",
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to verify Stripe key.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
