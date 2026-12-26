import { NextResponse } from "next/server";
import { isValidPublicHandle, safeDecodeParam } from "@/lib/auth-guard";
import { getServiceSupabase } from "@/lib/billing";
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
  const cleanUsername = safeDecodeParam(username).trim().toLowerCase();

  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ configured: false, username: cleanUsername });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in to view your profile analytics." },
      { status: 401 }
    );
  }

  if (!isValidPublicHandle(cleanUsername)) {
    return NextResponse.json(
      { error: "Invalid profile handle." },
      { status: 400 }
    );
  }

  const admin = getServiceSupabase() || supabase;
  const { data: ownerProf } = await admin
    .from("profiles")
    .select("user_id, plan")
    .eq("username", cleanUsername)
    .maybeSingle();

  const adminEmails = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const isAdmin = Boolean(
    user.email && adminEmails.includes(user.email.toLowerCase())
  );

  if (!isAdmin && (!ownerProf || ownerProf.user_id !== user.id)) {
    return NextResponse.json(
      { error: "Forbidden: analytics belong to the profile owner." },
      { status: 403 }
    );
  }

  const isPro =
    ownerProf?.plan === "pro" || ownerProf?.plan === "lifetime" || isAdmin;
  const windowDays = isPro ? 30 : 7;

  const since = new Date();
  since.setDate(since.getDate() - windowDays);

  const { data, error } = await admin
    .from("profile_events")
    .select("profile_username, event_type, target_id, target_label, referrer, created_at")
    .eq("profile_username", cleanUsername)
    .gte("created_at", since.toISOString())
    .order("created_at", { ascending: true })
    .limit(5000);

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

  return NextResponse.json(
    {
      configured: true,
      windowDays,
      summary: aggregateAnalyticsEvents(events, "supabase", windowDays),
    },
    {
      headers: { "Cache-Control": "private, no-store" },
    }
  );
}
