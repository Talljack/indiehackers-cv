import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isAdminEmail } from "@/lib/admin";
import { consumeRateLimit } from "@/lib/rate-limit";
import { getViewerPlan } from "@/lib/stories";
import { createServerSupabase } from "@/lib/supabase/server";

const FREE_DAILY_LIMIT = 10;
const PRO_DAILY_LIMIT = 80;

const RequestSchema = z.object({
  type: z.enum([
    "first_dollar",
    "mrr_milestone",
    "new_launch",
    "graveyard_lesson",
  ]),
  name: z.string().min(1).max(60),
  username: z.string().min(1).max(40),
  metric: z.string().min(1).max(40),
  headline: z.string().min(2).max(160),
  subtext: z.string().max(300).optional(),
});

function buildFallbackPosts(input: z.infer<typeof RequestSchema>) {
  const link = `https://indiehackers.cv/${input.username}`;
  return {
    x: `${input.metric} — ${input.headline}\n\n${input.subtext || "Shipping in public, one focused release at a time."}\n\nFull build-in-public log & live metrics: ${link}\n\n#buildinpublic #indiehackers`,
    jike: `记录一个新节点：${input.metric}\n\n${input.headline}。${input.subtext || "继续小步快跑，用真实上线和用户反馈检验想法。"}\n\n我的独立开发履历和实时产品进展都放在这里：${link}`,
    xhs: `独立开发新里程碑：${input.metric} 🚀\n\n今天记一笔：${input.headline}\n\n分享 3 点最近的真实体会：\n1. 先解决一个小而具体的痛点，比大而全更重要\n2. 从第 1 天就开始 Build in Public，把过程透明化\n3. 持续交付比完美主义更有复利\n\n完整项目清单和实时数据主页：${link}\n\n#独立开发者 #出海SaaS #BuildInPublic #副业创业`,
    provider: "template",
  };
}

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabase();
  const { data: auth } = (await supabase?.auth.getUser()) ?? { data: null };
  if (!auth?.user) {
    return NextResponse.json(
      { error: "Please sign in to generate AI milestone posts." },
      { status: 401 }
    );
  }

  const today = new Date().toISOString().slice(0, 10);
  const usageKey = `${auth.user.id}:${today}`;
  const isAdmin = Boolean(auth.user.email && isAdminEmail(auth.user.email));
  const plan = await getViewerPlan();
  const isPro = isAdmin || plan === "pro" || plan === "lifetime";
  const limit = isPro ? PRO_DAILY_LIMIT : FREE_DAILY_LIMIT;

  try {
    const json = await request.json();
    const parsed = RequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please fill in milestone metric and headline." },
        { status: 400 }
      );
    }
    if (!isAdmin) {
      const rl = await consumeRateLimit({
        scope: "milestone_post",
        key: usageKey,
        limit,
        windowSeconds: 86400,
      });
      if (!rl.allowed) {
        return NextResponse.json(
          {
            error: isPro
              ? `Daily fair-use cap reached (${limit}/day). Please try again tomorrow.`
              : `Daily free milestone post limit reached (${limit}/day). Upgrade to Pro for higher limits.`,
          },
          { status: 429 }
        );
      }
    }

    const input = parsed.data;
    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      return NextResponse.json(buildFallbackPosts(input));
    }

    const link = `https://indiehackers.cv/${input.username}`;
    const prompt = `You are a sharp, authentic indie hacker growth editor.
Write 3 platform-native Build-in-Public posts for this milestone (NO cringe hype, concrete and humble):
- Milestone Type: ${input.type}
- Maker: ${input.name} (${link})
- Key Metric: ${input.metric}
- Headline: ${input.headline}
- Context: ${input.subtext || "Solo indie hacker building in public"}

Return STRICT JSON ONLY with keys:
- "x": Punchy English X/Twitter post (< 270 chars), include ${link} and 1-2 tags
- "jike": Natural Chinese Jike (即刻) post for Chinese indie hackers (grounded, conversational, include ${link})
- "xhs": Engaging Chinese Xiaohongshu (小红书) post with crisp title line, 3 short bullet takeaways, ${link}, and 3-4 hashtags`;

    const res = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        temperature: 0.7,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "Output valid JSON with keys x, jike, xhs. Authentic indie founder voice.",
          },
          { role: "user", content: prompt },
        ],
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      return NextResponse.json(buildFallbackPosts(input));
    }

    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      return NextResponse.json(buildFallbackPosts(input));
    }

    const out = JSON.parse(content) as {
      x?: string;
      jike?: string;
      xhs?: string;
    };
    const fb = buildFallbackPosts(input);
    return NextResponse.json({
      x: out.x || fb.x,
      jike: out.jike || fb.jike,
      xhs: out.xhs || fb.xhs,
      provider: "deepseek",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to generate milestone posts." },
      { status: 500 }
    );
  }
}
