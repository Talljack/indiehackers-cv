import { NextResponse } from "next/server";
import {
  amountToUsd,
  persistVerifiedMakerRevenue,
  requireSignedInUser,
} from "@/lib/auth-guard";

interface CreemSubscription {
  id?: string;
  status?: string;
  product?: {
    price?: number;
    currency?: string;
    billing_period?: string;
  };
  price?: number;
  currency?: string;
  billing_period?: string;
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
            "Please provide a valid live read-only Creem API key (creem_...).",
        },
        { status: 400 }
      );
    }

    if (apiKey.startsWith("creem_test_")) {
      return NextResponse.json(
        {
          error:
            "Test keys (creem_test_...) cannot be used for public revenue verification. Please use a live read-only Creem API key.",
        },
        { status: 400 }
      );
    }

    const res = await fetch(
      "https://api.creem.io/v1/subscriptions/search?page_size=100",
      {
        headers: {
          "x-api-key": apiKey,
          Accept: "application/json",
        },
        cache: "no-store",
      }
    );

    if (!res.ok) {
      return NextResponse.json(
        {
          error:
            "Creem rejected this API key. Make sure your live Creem API key is valid and active.",
        },
        { status: 401 }
      );
    }

    const payload = (await res.json()) as {
      items?: CreemSubscription[];
      data?: CreemSubscription[];
    };
    const items = payload.items ?? payload.data ?? [];
    const activeSubs = items.filter(
      (s) => !s.status || s.status === "active" || s.status === "trialing"
    );

    let mrrUsd = 0;
    for (const sub of activeSubs) {
      const priceMinor = Number(sub.product?.price ?? sub.price ?? 0);
      const currency = sub.product?.currency || sub.currency || "usd";
      const priceUsd = amountToUsd(priceMinor, currency);
      const period = (
        sub.product?.billing_period ??
        sub.billing_period ??
        "every-month"
      ).toLowerCase();

      if (period.includes("year")) {
        mrrUsd += priceUsd / 12;
      } else if (period.includes("quarter") || period.includes("3-month")) {
        mrrUsd += priceUsd / 3;
      } else if (period.includes("6-month")) {
        mrrUsd += priceUsd / 6;
      } else {
        mrrUsd += priceUsd;
      }
    }

    const verifiedMrr = Math.round(mrrUsd);
    const verifiedAt = new Date().toISOString();
    await persistVerifiedMakerRevenue({
      userId: auth.userId,
      revenueSource: "creem_verified",
      mrrUsd: verifiedMrr,
      verifiedAt,
    });

    return NextResponse.json({
      verified: true,
      provider: "creem",
      revenueSource: "creem_verified",
      mrr: verifiedMrr,
      activeSubscriptions: activeSubs.length,
      verifiedAt,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to contact Creem API right now." },
      { status: 500 }
    );
  }
}
