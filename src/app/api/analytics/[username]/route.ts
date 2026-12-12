import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import {
  aggregateAnalyticsEvents,
  type LocalAnalyticsEvent,
} from "@/lib/analytics";

export async function GET(
  _request: Request,
  context: { params: Promise<{ username: string }> }
) {
  const { username } = await context.params;
  const cleanUsername = decodeURIComponent(username).toLowerCase();

  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ configured: false, username: cleanUsername });
  }

  const since = new Date();
  since.setDate(since.getDate() - 7);

  const { data, error } = await supabase
    .from("profile_events")
    .select("profile_username, event_type, target_id, target_label, referrer, created_at")
    .ilike("profile_username", cleanUsername)
    .gte("created_at", since.toISOString())
    .order("created_at", { ascending: true })
    .limit(2000);

  if (error || !data) {
    return NextResponse.json({ configured: false, username: cleanUsername });
  }

  const events: LocalAnalyticsEvent[] = data.map((row) => ({
    username: row.profile_username,
    eventType: row.event_type,
    targetId: row.target_id ?? undefined,
    targetLabel: row.target_label ?? undefined,
    referrer: row.referrer ?? undefined,
    createdAt: row.created_at,
  }));

  return NextResponse.json({
    configured: true,
    summary: aggregateAnalyticsEvents(events, "supabase"),
  });
}
