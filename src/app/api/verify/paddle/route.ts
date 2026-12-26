import { NextResponse } from "next/server";
import {
  amountToUsd,
  persistVerifiedMakerRevenue,
  requireSignedInUser,
} from "@/lib/auth-guard";

interface PaddleItem {
  quantity?: number;
  price?: {
    unit_price?: { amount?: string; currency_code?: string };
    billing_cycle?: { interval?: string; frequency?: number };
  };
}

interface PaddleSubscription {
  id: string;
  status?: string;
  items?: PaddleItem[];
}

export async function POST(request: Request) {
  const auth = await requireSignedInUser("Please sign in to verify revenue.");
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as { apiKey?: string };
    const apiKey = body.apiKey?.trim();

    if (!apiKey || apiKey.length < 16) {
      return NextResponse.json(
        {
          error:
            "Please provide a valid live read-only Paddle Billing API key (pdl_live_...).",
        },
        { status: 400 }
      );
    }

    if (apiKey.startsWith("pdl_sdbx_")) {
      return NextResponse.json(
        {
          error:
            "Sandbox keys (pdl_sdbx_...) cannot be used for public revenue verification. Please use a live read-only Paddle Billing key.",
        },
        { status: 400 }
      );
    }

    const res = await fetch(
      "https://api.paddle.com/subscriptions?status=active&per_page=100",
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          Accept: "application/json",
        },
        cache: "no-store",
      }
    );

    if (!res.ok) {
      return NextResponse.json(
        {
          error:
            "Paddle rejected this API key. Make sure it has read-only subscriptions permission.",
        },
        { status: 401 }
      );
    }

    const payload = (await res.json()) as { data?: PaddleSubscription[] };
    const subs = payload.data ?? [];

    let mrrUsd = 0;
    for (const sub of subs) {
      for (const item of sub.items ?? []) {
        const amountMinor = Number(item.price?.unit_price?.amount ?? 0);
        const currency = item.price?.unit_price?.currency_code || "usd";
        const qty = item.quantity ?? 1;
        const interval = item.price?.billing_cycle?.interval ?? "month";
        const freq = Math.max(item.price?.billing_cycle?.frequency ?? 1, 1);
        const totalUsd = amountToUsd(amountMinor, currency) * qty;

        if (interval === "year") {
          mrrUsd += totalUsd / (12 * freq);
        } else if (interval === "week") {
          mrrUsd += (totalUsd * 4.33) / freq;
        } else if (interval === "day") {
          mrrUsd += (totalUsd * 30) / freq;
        } else {
          mrrUsd += totalUsd / freq;
        }
      }
    }

    const verifiedMrr = Math.round(mrrUsd);
    const verifiedAt = new Date().toISOString();
    await persistVerifiedMakerRevenue({
      userId: auth.userId,
      revenueSource: "paddle_verified",
      mrrUsd: verifiedMrr,
      verifiedAt,
    });

    return NextResponse.json({
      verified: true,
      provider: "paddle",
      revenueSource: "paddle_verified",
      mrr: verifiedMrr,
      activeSubscriptions: subs.length,
      verifiedAt,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to contact Paddle Billing API right now." },
      { status: 500 }
    );
  }
}
