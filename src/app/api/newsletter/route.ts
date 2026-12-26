import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";
import { getServiceSupabase } from "@/lib/billing";
import { sendNewsletterWelcomeEmail } from "@/lib/email";

const SubscribeSchema = z.object({
  email: z.string().email().max(160),
  source: z.string().max(64).optional(),
  locale: z.enum(["en", "zh"]).optional(),
  website: z.string().max(200).optional(), // honeypot
});

const ipHits = new Map<string, { count: number; resetAt: number }>();

function checkNewsletterRateLimit(ip: string): boolean {
  const now = Date.now();
  if (ipHits.size > 2000) {
    for (const [k, v] of ipHits) {
      if (v.resetAt <= now) ipHits.delete(k);
    }
  }
  const hit = ipHits.get(ip);
  if (!hit || hit.resetAt <= now) {
    ipHits.set(ip, { count: 1, resetAt: now + 60 * 60 * 1000 });
    return true;
  }
  if (hit.count >= 5) return false;
  hit.count += 1;
  return true;
}

export async function POST(request: Request) {
  try {
    const forwarded = request.headers.get("x-forwarded-for") || "";
    const clientIp =
      forwarded.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";

    if (!checkNewsletterRateLimit(clientIp)) {
      return NextResponse.json(
        { error: "Too many subscription attempts. Please try again later." },
        { status: 429 }
      );
    }

    const json = await request.json();
    const parsed = SubscribeSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    // Silent success for automated bots filling hidden honeypot field
    if (parsed.data.website && parsed.data.website.trim().length > 0) {
      return NextResponse.json({
        ok: true,
        alreadySubscribed: false,
        welcomeEmailSent: false,
      });
    }

    const email = parsed.data.email.trim().toLowerCase();
    const source = parsed.data.source || "homepage";
    const locale = parsed.data.locale || "zh";

    const db = getServiceSupabase() || (await createServerSupabase());
    if (db) {
      const { error } = await db
        .from("newsletter_subscribers")
        .insert({ email, source, locale });

      if (error) {
        if (error.code === "23505") {
          return NextResponse.json({
            ok: true,
            alreadySubscribed: true,
          });
        }
        if (error.code === "42P01" || error.message?.includes("newsletter_subscribers")) {
          await db.from("submissions").insert({
            maker_name: "Newsletter Subscriber",
            username: "newsletter",
            submitted_by: email,
            story_pitch: `Weekly Indie Case Study Newsletter signup (${source}, ${locale})`,
          });
        } else {
          return NextResponse.json(
            { error: "Unable to save subscription right now." },
            { status: 500 }
          );
        }
      }
    }

    // Send bilingual welcome email with 3 featured case studies via Resend
    const emailResult = await sendNewsletterWelcomeEmail(email, locale).catch(
      () => ({ sent: false })
    );

    // Optional founder Telegram ping
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const ownerChat = process.env.OWNER_TELEGRAM_CHAT_ID;
    if (botToken && ownerChat) {
      await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: ownerChat,
          text: `📬 New indiehackers.cv newsletter subscriber: ${email} (${source})`,
        }),
      }).catch(() => {});
    }

    return NextResponse.json({
      ok: true,
      alreadySubscribed: false,
      welcomeEmailSent: emailResult.sent,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to subscribe. Please try again." },
      { status: 500 }
    );
  }
}
