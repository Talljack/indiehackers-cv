import { NextRequest, NextResponse } from "next/server";
import { isAdminEmail } from "@/lib/admin";
import { getAgentLogs } from "@/lib/agent-logs";
import { createServerSupabase } from "@/lib/supabase/server";

async function authorizeAdminOrCron(req: NextRequest): Promise<boolean> {
  const secret = process.env.CRON_SECRET?.trim();
  if (secret && req.headers.get("authorization") === `Bearer ${secret}`) {
    return true;
  }
  const supabase = await createServerSupabase();
  if (supabase) {
    const { data } = await supabase.auth.getUser();
    if (data.user && isAdminEmail(data.user.email)) {
      return true;
    }
  }
  return false;
}

export async function GET(req: NextRequest) {
  const allowed = await authorizeAdminOrCron(req);
  if (!allowed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const rawFilter = url.searchParams.get("filter") || "all";
  const validFilters = ["all", "down", "up", "fallback", "offtopic"] as const;
  const filter = (validFilters as readonly string[]).includes(rawFilter)
    ? (rawFilter as (typeof validFilters)[number])
    : "all";
  const limit = Number(url.searchParams.get("limit") || 50);

  const report = await getAgentLogs(filter, Number.isFinite(limit) ? limit : 50);
  return NextResponse.json({ ok: true, filter, ...report });
}
