import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { z } from "zod";
import { requireSignedInUser } from "@/lib/auth-guard";

const bodySchema = z.object({
  apiKey: z.string().trim().min(10),
});

export async function POST(req: NextRequest) {
  const auth = await requireSignedInUser("Please sign in to verify revenue.");
  if (!auth.ok) return auth.response;

  try {
    const json = await req.json();
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide a valid Stripe Restricted Key." },
        { status: 400 }
      );
    }

    const { apiKey } = parsed.data;
    if (!apiKey.startsWith("rk_live_") && !apiKey.startsWith("rk_test_")) {
      return NextResponse.json(
        {
          error:
            "For your security, only read-only Restricted Keys (rk_live_... or rk_test_...) are accepted.",
        },
        { status: 400 }
      );
    }

    const stripe = new Stripe(apiKey);
    let mrrCents = 0;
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
          const qty = item.quantity ?? 1;
          const interval = item.price.recurring?.interval;
          const intervalCount = item.price.recurring?.interval_count ?? 1;
          const total = unitAmount * qty;

          if (interval === "month") {
            mrrCents += total / intervalCount;
          } else if (interval === "year") {
            mrrCents += total / (12 * intervalCount);
          } else if (interval === "week") {
            mrrCents += (total * 4.333) / intervalCount;
          } else if (interval === "day") {
            mrrCents += (total * 30) / intervalCount;
          }
        }
      }

      hasMore = subs.has_more;
      startingAfter = subs.data[subs.data.length - 1]?.id;
      pageCount += 1;
    }

    return NextResponse.json({
      verified: true,
      mrr: Math.round(mrrCents / 100),
      activeSubscriptions,
      mode: apiKey.startsWith("rk_live_") ? "live" : "test",
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to verify Stripe key.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
