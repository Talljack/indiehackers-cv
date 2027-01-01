import { NextResponse } from "next/server";
import { getAdminEmails, isAdminEmail } from "@/lib/admin";
import { readPrivateJson, writePrivateJson } from "@/lib/app-store";
import { getServiceSupabase } from "@/lib/billing";
import { sendNewsletterBroadcastEmail } from "@/lib/email";
import { getMergedStories } from "@/lib/stories";
import { createServerSupabase } from "@/lib/supabase/server";
import { formatMrr } from "@/lib/utils";

export const maxDuration = 60;

const STATE_PATH = "cron/weekly-newsletter-state.json";

interface WeeklyState {
  lastSentWeek?: string;
  lastSentAt?: string;
  sentSlugs?: string[];
}

function getIsoWeekKey(date = new Date()): string {
  const d = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(
    ((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7
  );
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

async function isAuthorized(request: Request): Promise<boolean> {
  const secret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get("authorization") || "";
  if (secret && authHeader === `Bearer ${secret}`) return true;

  const supabase = await createServerSupabase();
  if (!supabase) return false;
  const { data } = await supabase.auth.getUser();
  return Boolean(data.user?.email && isAdminEmail(data.user.email));
}

async function runWeeklyNewsletter(request: Request) {
  if (!(await isAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const previewOnly = url.searchParams.get("preview") === "1";
  const force = url.searchParams.get("force") === "1";
  const weekKey = getIsoWeekKey();

  const state = await readPrivateJson<WeeklyState>(STATE_PATH, {
    sentSlugs: [],
  });
  if (!previewOnly && !force && state.lastSentWeek === weekKey) {
    return NextResponse.json({
      ok: true,
      skipped: true,
      reason: `Weekly newsletter already sent for ${weekKey}.`,
    });
  }

  const allStories = await getMergedStories();
  const previouslySent = new Set(state.sentSlugs || []);
  const fresh = allStories.filter((s) => !previouslySent.has(s.story.slug));
  const picks = (fresh.length >= 2 ? fresh : allStories).slice(0, 2);

  if (picks.length === 0) {
    return NextResponse.json({
      ok: true,
      skipped: true,
      reason: "No stories available.",
    });
  }

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://indiehackers.cv"
  ).replace(/\/$/, "");

  const subject = `本周精选 ${picks.length} 个真实盈利独立项目拆解 (${weekKey}) · indiehackers.cv`;
  const headline = `周二独立开发实战拆解 · ${weekKey}`;
  const bodyMarkdown = [
    "本周精选 2 个真实盈利独立产品的冷启动打法与变现复盘：",
    "",
    ...picks.flatMap((item, idx) => [
      `${idx + 1}. 【${item.maker.name}${item.maker.totalMrr > 0 ? ` · ${formatMrr(item.maker.totalMrr)}/mo` : ""}】${item.story.headline.zh || item.story.headline.en}`,
      `核心摘要：${(item.story.summary.zh || item.story.summary.en).slice(0, 140)}`,
      `第一笔收入：${(item.story.howFirstDollar.zh || item.story.howFirstDollar.en).slice(0, 130)}`,
      `阅读全文：${siteUrl}/stories/${item.story.slug}`,
      "",
    ]),
    "顺手试试：免费给你的产品跑一次 5 秒落地页转化体检 → https://indiehackers.cv/launch?tab=roast",
  ].join("\n");

  const admin = getServiceSupabase();
  let recipients: string[] = [];

  if (previewOnly) {
    recipients = getAdminEmails();
  } else if (admin) {
    const { data } = await admin
      .from("newsletter_subscribers")
      .select("email")
      .limit(1000);
    recipients = Array.from(
      new Set(
        (data || [])
          .map((r: { email: string }) => (r.email || "").trim().toLowerCase())
          .filter((e) => e.includes("@") && !e.endsWith("@resend.dev"))
      )
    );
  }

  if (recipients.length === 0) {
    return NextResponse.json({
      ok: true,
      skipped: true,
      reason: previewOnly
        ? "No ADMIN_EMAILS configured for preview."
        : "No newsletter subscribers yet.",
    });
  }

  let sentCount = 0;
  for (const to of recipients) {
    const res = await sendNewsletterBroadcastEmail({
      to,
      subject: previewOnly ? `[PREVIEW] ${subject}` : subject,
      headline,
      bodyMarkdown,
      ctaLabel: "查看全部真实盈利案例 →",
      ctaUrl: `${siteUrl}/stories`,
    });
    if (res.sent) sentCount += 1;
  }

  if (!previewOnly && sentCount > 0) {
    const nextSentSlugs = Array.from(
      new Set([
        ...(state.sentSlugs || []),
        ...picks.map((p) => p.story.slug),
      ])
    ).slice(-120);
    await writePrivateJson(STATE_PATH, {
      lastSentWeek: weekKey,
      lastSentAt: new Date().toISOString(),
      sentSlugs: nextSentSlugs,
    });
  }

  return NextResponse.json({
    ok: true,
    previewOnly,
    weekKey,
    sentCount,
    totalRecipients: recipients.length,
    slugs: picks.map((p) => p.story.slug),
  });
}

export async function GET(request: Request) {
  return runWeeklyNewsletter(request);
}

export async function POST(request: Request) {
  return runWeeklyNewsletter(request);
}
