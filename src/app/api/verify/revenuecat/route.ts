import { NextResponse } from "next/server";
import {
  persistVerifiedMakerRevenue,
  requireSignedInUser,
} from "@/lib/auth-guard";

interface RcProject {
  id: string;
  name?: string;
}

interface RcOverviewMetric {
  id?: string;
  name?: string;
  value?: number;
}

export async function POST(request: Request) {
  const auth = await requireSignedInUser("Please sign in to verify revenue.");
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as { apiKey?: string; projectId?: string };
    const apiKey = body.apiKey?.trim();

    if (!apiKey || apiKey.length < 16) {
      return NextResponse.json(
        {
          error:
            "Please provide a valid RevenueCat v2 secret API key (sk_...) with read-only metrics access.",
        },
        { status: 400 }
      );
    }

    const headers = {
      Authorization: `Bearer ${apiKey}`,
      Accept: "application/json",
    };

    let projectId = body.projectId?.trim();
    if (!projectId) {
      const projRes = await fetch("https://api.revenuecat.com/v2/projects", {
        headers,
        cache: "no-store",
      });
      if (!projRes.ok) {
        return NextResponse.json(
          {
            error:
              "RevenueCat rejected this API key. Ensure it is a v2 key with project & charts_metrics:overview read access.",
          },
          { status: 401 }
        );
      }
      const projData = (await projRes.json()) as { items?: RcProject[] };
      projectId = projData.items?.[0]?.id;
    }

    if (!projectId) {
      return NextResponse.json(
        { error: "No RevenueCat project found for this API key." },
        { status: 404 }
      );
    }

    const metricsRes = await fetch(
      `https://api.revenuecat.com/v2/projects/${encodeURIComponent(projectId)}/metrics/overview`,
      {
        headers,
        cache: "no-store",
      }
    );

    if (!metricsRes.ok) {
      return NextResponse.json(
        {
          error:
            "Could not read RevenueCat overview metrics. Enable charts_metrics:overview read scope.",
        },
        { status: 401 }
      );
    }

    const metricsData = (await metricsRes.json()) as {
      metrics?: RcOverviewMetric[];
    };
    const metrics = metricsData.metrics ?? [];

    const mrrMetric = metrics.find(
      (m) =>
        m.id?.toLowerCase() === "mrr" ||
        m.name?.toLowerCase().includes("mrr")
    );
    const activeSubsMetric = metrics.find(
      (m) =>
        m.id?.toLowerCase() === "active_subscriptions" ||
        m.name?.toLowerCase().includes("active subscriptions")
    );

    const verifiedMrr = Math.round(Number(mrrMetric?.value ?? 0));
    const verifiedAt = new Date().toISOString();
    await persistVerifiedMakerRevenue({
      userId: auth.userId,
      revenueSource: "revenuecat_verified",
      mrrUsd: verifiedMrr,
      verifiedAt,
    });

    return NextResponse.json({
      verified: true,
      provider: "revenuecat",
      revenueSource: "revenuecat_verified",
      mrr: verifiedMrr,
      activeSubscriptions: Math.round(Number(activeSubsMetric?.value ?? 0)),
      verifiedAt,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to contact RevenueCat API right now." },
      { status: 500 }
    );
  }
}
