import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/admin";
import { getServiceSupabase } from "@/lib/billing";
import { sendNewsletterBroadcastEmail } from "@/lib/email";

const BroadcastSchema = z.object({
  mode: z.enum(["test", "broadcast"]).default("test"),
  subject: z.string().min(4).max(160),
  headline: z.string().min(4).max(160),
  bodyMarkdown: z.string().min(10).max(8000),
  ctaLabel: z.string().max(60).optional(),
  ctaUrl: z.string().max(300).optional(),
});

async function requireAdmin() {
  const supabase = await createServerSupabase();
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  if (!data.user || !isAdminEmail(data.user.email)) return null;
  return data.user;
}

export async function GET() {
  const user = await requireAdmin();
  if (!user) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const admin = getServiceSupabase();
  if (!admin) {
    return NextResponse.json(
      { error: "Service role key not configured." },
      { status: 503 }
    );
  }

  const { data, error } = await admin
    .from("newsletter_subscribers")
    .select("id, email, source, locale, created_at")
    .order("created_at", { ascending: false })
    .limit(500);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    total: data?.length ?? 0,
    subscribers: data ?? [],
  });
}

export async function POST(request: Request) {
  const user = await requireAdmin();
  if (!user || !user.email) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const parsed = BroadcastSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please fill in subject, headline, and body content." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  if (d.mode === "test") {
    const res = await sendNewsletterBroadcastEmail({
      to: user.email,
      subject: `[TEST] ${d.subject}`,
      headline: d.headline,
      bodyMarkdown: d.bodyMarkdown,
      ctaLabel: d.ctaLabel,
      ctaUrl: d.ctaUrl,
    });
    return NextResponse.json({
      ok: res.sent,
      mode: "test",
      sentCount: res.sent ? 1 : 0,
      recipient: user.email,
      reason: res.reason,
    });
  }

  const admin = getServiceSupabase();
  if (!admin) {
    return NextResponse.json(
      { error: "Service role key not configured." },
      { status: 503 }
    );
  }

  const { data: rows, error } = await admin
    .from("newsletter_subscribers")
    .select("email")
    .limit(500);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const recipients = (rows ?? [])
    .map((r) => String(r.email || "").trim().toLowerCase())
    .filter((email) => email.includes("@") && !email.endsWith("@resend.dev"));

  let sentCount = 0;
  for (const email of recipients) {
    const res = await sendNewsletterBroadcastEmail({
      to: email,
      subject: d.subject,
      headline: d.headline,
      bodyMarkdown: d.bodyMarkdown,
      ctaLabel: d.ctaLabel,
      ctaUrl: d.ctaUrl,
    });
    if (res.sent) sentCount += 1;
  }

  return NextResponse.json({
    ok: true,
    mode: "broadcast",
    totalRecipients: recipients.length,
    sentCount,
  });
}
