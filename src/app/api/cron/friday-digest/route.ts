import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");
  if (secret && authHeader !== `Bearer ${secret}`) {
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

  const supabase = createClient(url, srk);
  const { data: profiles, error } = await supabase
    .from("profiles")
    .select(
      "user_id, username, name, github_handle, total_mrr, revenue_source, telegram_chat_id"
    )
    .eq("weekly_digest_enabled", true)
    .limit(50);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const origin =
    process.env.NEXT_PUBLIC_SITE_URL || "https://indiehackers.cv";
  let processed = 0;

  for (const p of profiles ?? []) {
    try {
      await fetch(`${origin}/api/digest/weekly`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: p.username,
          name: p.name,
          githubHandle: p.github_handle || undefined,
          mrrCurrent: Number(p.total_mrr || 0),
          verifiedSource: p.revenue_source || "public_reported",
          telegramChatId: p.telegram_chat_id || undefined,
        }),
      });
      processed += 1;
    } catch {
      // continue to next profile
    }
  }

  return NextResponse.json({
    ok: true,
    optedInProfiles: profiles?.length ?? 0,
    processed,
    ranAt: new Date().toISOString(),
  });
}
