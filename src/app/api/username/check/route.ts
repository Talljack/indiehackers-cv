import { NextResponse } from "next/server";
import { getCuratedMaker } from "@/data/curated-makers";
import { getServiceSupabase } from "@/lib/billing";
import { createServerSupabase } from "@/lib/supabase/server";

/** Must match the DB check constraint on profiles.username */
const USERNAME_RE = /^[a-z0-9][a-z0-9_-]{1,31}$/;

/** Top-level routes and brand words that can never be a vanity handle */
const RESERVED = new Set([
  "admin", "api", "app", "auth", "about", "account", "blog", "billing",
  "dashboard", "docs", "for-sale", "help", "icon", "launch", "login",
  "logout", "me", "new", "opengraph-image", "pricing", "privacy", "profile",
  "refund", "robots", "root", "settings", "signin", "signup", "sitemap",
  "sponsor", "static", "stories", "submit", "support", "terms", "www",
  "indiehackers", "indiehackers-cv", "official", "team",
]);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const raw = (searchParams.get("username") || "").trim().toLowerCase();

  if (!USERNAME_RE.test(raw)) {
    return NextResponse.json({
      available: false,
      reason: "invalid",
      username: raw,
    });
  }

  if (RESERVED.has(raw)) {
    return NextResponse.json({ available: false, reason: "reserved", username: raw });
  }

  // Identify the caller so their own current handle counts as available
  let currentUserId: string | null = null;
  try {
    const supabase = await createServerSupabase();
    const { data } = (await supabase?.auth.getUser()) ?? { data: null };
    currentUserId = data?.user?.id ?? null;
  } catch {
    currentUserId = null;
  }

  const admin = getServiceSupabase();
  if (admin) {
    const { data: row } = await admin
      .from("profiles")
      .select("user_id")
      .eq("username", raw)
      .maybeSingle();
    if (row) {
      const own = Boolean(currentUserId && row.user_id === currentUserId);
      return NextResponse.json({
        available: own,
        reason: own ? "own" : "taken",
        username: raw,
      });
    }
  }

  // Curated (unclaimed) founder pages can only be taken by a verified claimant
  if (getCuratedMaker(raw)) {
    if (admin && currentUserId) {
      const { data: claim } = await admin
        .from("claim_requests")
        .select("id")
        .eq("username", raw)
        .eq("claimed_by_user_id", currentUserId)
        .eq("verified", true)
        .limit(1)
        .maybeSingle();
      if (claim) {
        return NextResponse.json({
          available: true,
          reason: "own",
          username: raw,
        });
      }
    }
    return NextResponse.json({ available: false, reason: "curated", username: raw });
  }

  return NextResponse.json({ available: true, reason: "free", username: raw });
}
