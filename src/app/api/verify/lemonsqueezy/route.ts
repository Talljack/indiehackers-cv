import { NextResponse } from "next/server";
import { z } from "zod";
import {
  amountToUsd,
  persistVerifiedMakerRevenue,
  requireSignedInUser,
} from "@/lib/auth-guard";

const LemonSchema = z.object({
  apiKey: z.string().min(16).max(300),
});

interface LemonSubscriptionItem {
  attributes?: {
    status?: string;
    test_mode?: boolean;
    currency?: string;
    first_subscription_item?: {
      quantity?: number;
    };
    variant_name?: string;
    product_name?: string;
    billing_anchor?: number;
    renews_at?: string;
    total?: number;
    subtotal?: number;
  };
}

export async function POST(request: Request) {
  const auth = await requireSignedInUser("Please sign in to verify revenue.");
  if (!auth.ok) return auth.response;

  try {
    const json = await request.json();
    const parsed = LemonSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid Lemon Squeezy API key." },
        { status: 400 }
      );
    }

    const res = await fetch(
      "https://api.lemonsqueezy.com/v1/subscriptions?filter[status]=active&page[size]=100",
      {
        headers: {
          Accept: "application/vnd.api+json",
          Authorization: `Bearer ${parsed.data.apiKey.trim()}`,
        },
        signal: AbortSignal.timeout(10000),
      }
    );

    if (!res.ok) {
      return NextResponse.json(
        {
          error:
            res.status === 401
              ? "Lemon Squeezy rejected the API key. Check that it is valid and active."
              : `Lemon Squeezy API returned HTTP ${res.status}.`,
        },
        { status: 400 }
      );
    }

    const payload = (await res.json()) as {
      data?: LemonSubscriptionItem[];
    };
    const subs = payload.data ?? [];

    if (subs.length > 0 && subs.every((item) => item.attributes?.test_mode === true)) {
      return NextResponse.json(
        {
          error:
            "Test-mode Lemon Squeezy subscriptions cannot be used for public revenue verification.",
        },
        { status: 400 }
      );
    }

    const liveSubs = subs.filter((item) => item.attributes?.test_mode !== true);
    let mrrUsd = 0;
    for (const item of liveSubs) {
      const attrs = item.attributes;
      if (!attrs) continue;
      const amountMinor = Number(attrs.subtotal ?? attrs.total ?? 0);
      const usd = amountToUsd(amountMinor, attrs.currency || "usd");
      const isYearly = /year|annual/i.test(attrs.variant_name || "");
      mrrUsd += isYearly ? usd / 12 : usd;
    }

    const mrr = Math.round(mrrUsd);
    const verifiedAt = new Date().toISOString();
    await persistVerifiedMakerRevenue({
      userId: auth.userId,
      revenueSource: "lemonsqueezy_verified",
      mrrUsd: mrr,
      verifiedAt,
    });

    return NextResponse.json({
      verified: true,
      provider: "lemonsqueezy",
      revenueSource: "lemonsqueezy_verified",
      mrr,
      activeSubscriptions: liveSubs.length,
      verifiedAt,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to connect to Lemon Squeezy API." },
      { status: 500 }
    );
  }
}
