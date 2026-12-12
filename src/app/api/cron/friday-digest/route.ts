import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { sendFridayDigestEmail } from "@/lib/email";
import {
  getDecryptedStripeKey,
  mergeVerifiedProfileMeta,
} from "@/lib/app-store";
import { fetchLiveStripeMetrics } from "@/app/api/verify/stripe/route";

async function runFridayDigestCron(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get("authorization");
  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const srk = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !srk) {
    return NextResponse.json(
      { error: "Supabase service credentials not configured." },
      { status: 503 }
    );
  }

  const supabase = createClient(url, srk, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Pro/Lifetime entitlement enforced at cron level
  const { data: profiles, error } = await supabase
    .from("profiles")
    .select(
      "user_id, username, name, github_handle, total_mrr, revenue_source, telegram_chat_id, plan"
    )
    .eq("weekly_digest_enabled", true)
    .in("plan", ["pro", "lifetime"])
    .limit(50);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const origin = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://indiehackers.cv"
  ).replace(/\/$/, "");
  let processed = 0;
  let emailed = 0;

  for (const p of profiles ?? []) {
    try {
      const mrrPrevious = Number(p.total_mrr || 0);
      let mrrCurrent = mrrPrevious;
      let verifiedSource = p.revenue_source || "public_reported";

      // If Pro/Lifetime user enabled encrypted Stripe read-only vault key, pull live MRR & 6-month history
      if (p.user_id) {
        const storedKey = await getDecryptedStripeKey(p.user_id);
        if (storedKey && storedKey.startsWith("rk_live_")) {
          try {
            const live = await fetchLiveStripeMetrics(storedKey);
            mrrCurrent = live.mrr;
            verifiedSource = "stripe_verified";
            await supabase
              .from("profiles")
              .update({
                total_mrr: live.mrr,
                revenue_source: "stripe_verified",
              })
              .eq("user_id", p.user_id);
            await mergeVerifiedProfileMeta(p.username, {
              verifiedAt: new Date().toISOString(),
              source: "stripe_verified",
              mrrHistory: live.mrrHistory,
              autoSyncEnabled: true,
            });
          } catch {
            // keep last known MRR if Stripe temporarily fails
          }
        }
      }

      const res = await fetch(`${origin}/api/digest/weekly`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${secret}`,
        },
        body: JSON.stringify({
          username: p.username,
          name: p.name,
          githubHandle: p.github_handle || undefined,
          mrrCurrent,
          mrrPrevious,
          verifiedSource,
          telegramChatId: p.telegram_chat_id || undefined,
          publishPublic: true,
        }),
      });
      if (!res.ok) continue;
      const payload = (await res.json()) as {
        digest?: {
          week_label?: string;
          commits_count?: number;
          mrr_current?: number;
          post_x?: string;
          post_jike?: string;
        };
        posters?: { landscape?: string; portrait?: string };
      };
      processed += 1;

      if (p.user_id && payload.digest) {
        const { data: authUser } = await supabase.auth.admin.getUserById(
          p.user_id
        );
        const makerEmail = authUser?.user?.email;
        if (makerEmail) {
          const emailRes = await sendFridayDigestEmail({
            email: makerEmail,
            name: p.name || p.username,
            username: p.username,
            weekLabel: payload.digest.week_label || "This Week",
            mrrCurrent: Number(payload.digest.mrr_current ?? p.total_mrr ?? 0),
            commitsCount: Number(payload.digest.commits_count ?? 0),
            postX: payload.digest.post_x || "",
            postJike: payload.digest.post_jike || "",
            posterLandscapeUrl: `${origin}${payload.posters?.landscape || ""}`,
            posterPortraitUrl: `${origin}${payload.posters?.portrait || ""}`,
          });
          if (emailRes.sent) emailed += 1;
        }
      }
    } catch {
      // continue to next profile
    }
  }

  return NextResponse.json({
    ok: true,
    optedInProProfiles: profiles?.length ?? 0,
    processed,
    emailed,
    ranAt: new Date().toISOString(),
  });
}

export async function GET(request: Request) {
  return runFridayDigestCron(request);
}

export async function POST(request: Request) {
  return runFridayDigestCron(request);
}
