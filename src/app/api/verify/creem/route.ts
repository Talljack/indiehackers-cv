import { NextResponse } from "next/server";
import { requireSignedInUser } from "@/lib/auth-guard";

interface CreemSubscription {
  id?: string;
  status?: string;
  product?: {
    price?: number;
    billing_period?: string;
  };
  price?: number;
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
            "Please provide a valid read-only Creem API key (creem_... or creem_test_...).",
        },
        { status: 400 }
      );
    }

    const baseUrl = apiKey.startsWith("creem_test_")
      ? "https://test-api.creem.io"
      : "https://api.creem.io";

    const res = await fetch(`${baseUrl}/v1/subscriptions/search?page_size=100`, {
      headers: {
        "x-api-key": apiKey,
        Accept: "application/json",
      },
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.json(
        {
          error:
            "Creem rejected this API key. Make sure your Creem API key is valid and active.",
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

    let mrrCents = 0;
    for (const sub of activeSubs) {
      const priceCents = Number(sub.product?.price ?? sub.price ?? 0);
      const period = (
        sub.product?.billing_period ??
        sub.billing_period ??
        "every-month"
      ).toLowerCase();

      if (period.includes("year")) {
        mrrCents += priceCents / 12;
      } else if (period.includes("quarter") || period.includes("3-month")) {
        mrrCents += priceCents / 3;
      } else if (period.includes("6-month")) {
        mrrCents += priceCents / 6;
      } else {
        mrrCents += priceCents;
      }
    }

    return NextResponse.json({
      verified: true,
      provider: "creem",
      revenueSource: "creem_verified",
      mrr: Math.round(mrrCents / 100),
      activeSubscriptions: activeSubs.length,
      verifiedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to contact Creem API right now." },
      { status: 500 }
    );
  }
}
