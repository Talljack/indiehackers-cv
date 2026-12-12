import { NextResponse } from "next/server";
import { requireSignedInUser } from "@/lib/auth-guard";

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
            "Please provide a valid read-only Paddle Billing API key (pdl_live_... or pdl_sdbx_...).",
        },
        { status: 400 }
      );
    }

    const baseUrl = apiKey.startsWith("pdl_sdbx_")
      ? "https://sandbox-api.paddle.com"
      : "https://api.paddle.com";

    const res = await fetch(
      `${baseUrl}/subscriptions?status=active&per_page=100`,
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

    let mrrCents = 0;
    for (const sub of subs) {
      for (const item of sub.items ?? []) {
        const amount = Number(item.price?.unit_price?.amount ?? 0);
        const qty = item.quantity ?? 1;
        const interval = item.price?.billing_cycle?.interval ?? "month";
        const freq = Math.max(item.price?.billing_cycle?.frequency ?? 1, 1);
        const total = amount * qty;

        if (interval === "year") {
          mrrCents += total / (12 * freq);
        } else if (interval === "week") {
          mrrCents += (total * 4.33) / freq;
        } else if (interval === "day") {
          mrrCents += (total * 30) / freq;
        } else {
          mrrCents += total / freq;
        }
      }
    }

    return NextResponse.json({
      verified: true,
      provider: "paddle",
      revenueSource: "paddle_verified",
      mrr: Math.round(mrrCents / 100),
      activeSubscriptions: subs.length,
      verifiedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to contact Paddle Billing API right now." },
      { status: 500 }
    );
  }
}
