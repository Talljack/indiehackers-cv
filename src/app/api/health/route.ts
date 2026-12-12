import { NextResponse } from "next/server";
import { getServiceSupabase } from "@/lib/billing";

export const dynamic = "force-dynamic";

/**
 * Lightweight 24/7 uptime health check endpoint for Better Stack / UptimeRobot.
 * Verifies Next.js runtime, Supabase DB connectivity, and core service readiness
 * without exposing any secret values.
 */
export async function GET() {
  const startedAt = Date.now();
  let dbOk = false;

  try {
    const admin = getServiceSupabase();
    if (admin) {
      const { error } = await admin
        .from("profiles")
        .select("id", { head: true, count: "estimated" })
        .limit(1);
      dbOk = !error;
    }
  } catch {
    dbOk = false;
  }

  const services = {
    database: dbOk,
    stripe: Boolean(
      process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET
    ),
    email: Boolean(process.env.RESEND_API_KEY),
    ai: Boolean(process.env.DEEPSEEK_API_KEY || process.env.OPENAI_API_KEY),
  };

  const healthy = services.database && services.stripe;
  return NextResponse.json(
    {
      status: healthy ? "ok" : "degraded",
      latencyMs: Date.now() - startedAt,
      timestamp: new Date().toISOString(),
      services,
    },
    {
      status: healthy ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    }
  );
}
