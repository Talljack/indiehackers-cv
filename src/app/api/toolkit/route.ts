import { NextRequest, NextResponse } from "next/server";
import { TOOLKIT_ITEMS } from "@/data/indie-toolkit";
import { isAdminEmail } from "@/lib/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import {
  getLiveCuratedToolkitItems,
  runDailyToolkitCuration,
} from "@/lib/toolkit-curator";

export const maxDuration = 60;

export async function GET() {
  const live = await getLiveCuratedToolkitItems();
  return NextResponse.json(
    {
      ok: true,
      updatedAt: live.updatedAt,
      curatedCount: live.items.length,
      items: [...live.items, ...TOOLKIT_ITEMS],
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    }
  );
}

export async function POST(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization") || "";
  const isCronAuth =
    Boolean(cronSecret) && authHeader === `Bearer ${cronSecret}`;

  if (!isCronAuth) {
    const supabase = await createServerSupabase();
    const { data } = (await supabase?.auth.getUser()) ?? { data: null };
    if (!data?.user || !isAdminEmail(data.user.email)) {
      return NextResponse.json({ error: "Admin or Cron access required." }, { status: 401 });
    }
  }

  const body = await req.json().catch(() => ({}));
  const limit = Math.min(6, Math.max(1, Number(body?.limit || 4)));
  const result = await runDailyToolkitCuration(limit);

  return NextResponse.json(result, { status: result.ok ? 200 : 500 });
}
