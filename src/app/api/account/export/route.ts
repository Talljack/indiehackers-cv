import { NextResponse } from "next/server";
import { getVerifiedProfileMeta, readPrivateJson } from "@/lib/app-store";
import { getServiceSupabase } from "@/lib/billing";
import { createServerSupabase } from "@/lib/supabase/server";

/** GDPR-style data export: everything we store about the signed-in maker. */
export async function GET() {
  const supabase = await createServerSupabase();
  const { data: auth } = (await supabase?.auth.getUser()) ?? { data: null };
  const user = auth?.user;
  if (!user) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  const admin = getServiceSupabase();
  if (!admin) {
    return NextResponse.json({ error: "Database is not configured." }, { status: 500 });
  }

  const { data: profile } = await admin
    .from("profiles")
    .select("*, products(*)")
    .eq("user_id", user.id)
    .maybeSingle();

  const username = (profile?.username as string | undefined)?.toLowerCase();

  const [events, orders, newsletter, verifiedMeta, bookmarks] =
    await Promise.all([
      username
        ? admin
            .from("profile_events")
            .select("event_type, target_label, referrer, created_at")
            .eq("profile_username", username)
            .order("created_at", { ascending: false })
            .limit(5000)
        : Promise.resolve({ data: [] }),
      user.email
        ? admin.from("orders").select("*").eq("email", user.email)
        : Promise.resolve({ data: [] }),
      user.email
        ? admin.from("newsletter_subscribers").select("*").eq("email", user.email)
        : Promise.resolve({ data: [] }),
      username ? getVerifiedProfileMeta(username) : Promise.resolve(null),
      readPrivateJson(`user-data/bookmarks/${user.id}.json`, null),
    ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    account: {
      id: user.id,
      email: user.email,
      createdAt: user.created_at,
      providers: user.app_metadata?.providers ?? [],
    },
    profile: profile ?? null,
    verifiedMeta: verifiedMeta ?? null,
    bookmarks: bookmarks ?? null,
    analyticsEvents: events.data ?? [],
    orders: orders.data ?? [],
    newsletter: newsletter.data ?? [],
  };

  const filename = `indiehackers-cv-${username || "account"}-${new Date()
    .toISOString()
    .slice(0, 10)}.json`;

  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
