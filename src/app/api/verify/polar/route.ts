import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSignedInUser } from "@/lib/auth-guard";

const PolarSchema = z.object({
  apiKey: z.string().min(12).max(300),
});

interface PolarSubscription {
  amount?: number;
  recurring_interval?: string;
  status?: string;
}

export async function POST(request: Request) {
  const auth = await requireSignedInUser("Please sign in to verify revenue.");
  if (!auth.ok) return auth.response;

  try {
    const json = await request.json();
    const parsed = PolarSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid Polar.sh Organization Access Token." },
        { status: 400 }
      );
    }

    const res = await fetch(
      "https://api.polar.sh/v1/subscriptions/?active=true&limit=100",
      {
        headers: {
          Accept: "application/json",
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
              ? "Polar.sh rejected the access token. Ensure it has subscriptions:read scope."
              : `Polar.sh API returned HTTP ${res.status}.`,
        },
        { status: 400 }
      );
    }

    const payload = (await res.json()) as { items?: PolarSubscription[] };
    const items = payload.items ?? [];

    let mrrCents = 0;
    for (const sub of items) {
      const amt = Number(sub.amount ?? 0);
      if (sub.recurring_interval === "year") {
        mrrCents += amt / 12;
      } else {
        mrrCents += amt;
      }
    }

    return NextResponse.json({
      verified: true,
      provider: "polar",
      mrr: Math.round(mrrCents / 100),
      activeSubscriptions: items.length,
      verifiedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to connect to Polar.sh API." },
      { status: 500 }
    );
  }
}
