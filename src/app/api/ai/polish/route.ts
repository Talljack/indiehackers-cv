import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isAdminEmail } from "@/lib/admin";
import { consumeRateLimit } from "@/lib/rate-limit";
import { getViewerPlan } from "@/lib/stories";
import { createServerSupabase } from "@/lib/supabase/server";

const FREE_DAILY_LIMIT = 10;
const PRO_DAILY_LIMIT = 80;

const schema = z.object({
  name: z.string().trim().min(1).max(80),
  draft: z.string().trim().min(2).max(600),
  products: z.array(z.string()).max(10).optional(),
  mrr: z.number().nonnegative().optional(),
});

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabase();
  const { data: auth } = (await supabase?.auth.getUser()) ?? { data: null };
  if (!auth?.user) {
    return NextResponse.json(
      { error: "Please sign in to use AI polish." },
      { status: 401 }
    );
  }

  const today = new Date().toISOString().slice(0, 10);
  const usageKey = `${auth.user.id}:${today}`;
  const isAdmin = Boolean(auth.user.email && isAdminEmail(auth.user.email));
  const plan = await getViewerPlan();
  const isPro = isAdmin || plan === "pro" || plan === "lifetime";
  const limit = isPro ? PRO_DAILY_LIMIT : FREE_DAILY_LIMIT;

  const apiKey = process.env.DEEPSEEK_API_KEY || process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "AI API key (DEEPSEEK_API_KEY) is not configured on the server." },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a brief bio or tagline first." },
        { status: 400 }
      );
    }
    if (!isAdmin) {
      const rl = await consumeRateLimit({
        scope: "ai_polish",
        key: usageKey,
        limit,
        windowSeconds: 86400,
      });
      if (!rl.allowed) {
        return NextResponse.json(
          {
            error: isPro
              ? `Daily fair-use cap reached (${limit}/day). Please try again tomorrow.`
              : `Daily free AI polish limit reached (${limit}/day). Upgrade to Pro for higher limits.`,
          },
          { status: 429 }
        );
      }
    }

    const useDeepSeek = Boolean(process.env.DEEPSEEK_API_KEY);
    const baseUrl = useDeepSeek
      ? "https://api.deepseek.com/v1/chat/completions"
      : "https://api.openai.com/v1/chat/completions";
    const model = useDeepSeek ? "deepseek-chat" : "gpt-4o-mini";

    const res = await fetch(baseUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              'You are a sharp indie hacker copywriter (like Pieter Levels / Marc Lou style: crisp, proof-of-work focused, zero corporate fluff). Return JSON: { "taglineEn": "max 90 chars", "taglineZh": "max 45 Chinese chars", "bioEn": "2 crisp sentences", "bioZh": "2 crisp Chinese sentences" }.',
          },
          {
            role: "user",
            content: JSON.stringify(parsed.data),
          },
        ],
      }),
      signal: AbortSignal.timeout(25000),
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: `AI provider returned HTTP ${res.status}` },
        { status: 502 }
      );
    }

    const data = await res.json();
    const content = data.choices?.[0]?.message?.content;
    const result = JSON.parse(content || "{}");

    return NextResponse.json({
      taglineEn: result.taglineEn || parsed.data.draft,
      taglineZh: result.taglineZh || parsed.data.draft,
      bioEn: result.bioEn || parsed.data.draft,
      bioZh: result.bioZh || parsed.data.draft,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to polish profile copy.",
      },
      { status: 500 }
    );
  }
}
