import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminEmail } from "@/lib/admin";
import { consumeRateLimit } from "@/lib/rate-limit";
import { getViewerPlan } from "@/lib/stories";
import { createServerSupabase } from "@/lib/supabase/server";

const FREE_LAUNCH_COPY_DAILY = 2;

const LaunchGenSchema = z.object({
  productName: z.string().min(1).max(80),
  url: z.string().max(300).optional(),
  tagline: z.string().min(2).max(200),
  targetAudience: z.string().max(200).optional(),
  story: z.string().max(1200).optional(),
  pricing: z.string().max(100).optional(),
  makerName: z.string().max(80).optional(),
});

interface LaunchCopyPack {
  productHuntTagline: string;
  productHuntComment: string;
  showHn: string;
  v2ex: string;
  reddit: string;
  xThread: string;
  jike: string;
}

function buildFallbackPack(input: z.infer<typeof LaunchGenSchema>): LaunchCopyPack {
  const name = input.productName.trim();
  const url = input.url?.trim() || "https://indiehackers.cv";
  const tagline = input.tagline.trim();
  const audience = input.targetAudience?.trim() || "indie hackers & solo founders";
  const pricing = input.pricing?.trim() || "Free tier + Pro";
  const maker = input.makerName?.trim() || "Founder";
  const story =
    input.story?.trim() ||
    `I kept running into this exact pain point every week while shipping solo, so I built ${name} to solve it cleanly.`;

  return {
    productHuntTagline: tagline.slice(0, 60),
    productHuntComment: `Hey Product Hunt! 👋\n\nI'm ${maker}, the solo maker behind ${name}.\n\nWhy I built it:\n${story}\n\nWho it's for: ${audience}\nPricing: ${pricing}\n\nI'd love your brutally honest feedback today — drop any questions below and I'll reply to every single comment! 🚀\n\nTry it live: ${url}`,
    showHn: `Title: Show HN: ${name} – ${tagline}\n\nHi HN,\n\nI built ${name} (${url}) for ${audience}.\n\nBackground: ${story}\n\nHappy to answer any technical questions about the architecture, trade-offs, or pricing (${pricing}). Feedback very welcome!`,
    v2ex: `标题：做了一个解决「${tagline}」的小工具 ${name}，分享给 V 友并送一波体验福利\n\n各位 V 友大家好，我是独立开发者 ${maker}。\n\n前阵子自己在做项目时一直被这个问题折磨：${story}\n\n于是花了点时间做了 ${name}（体验地址：${url}），主要面向 ${audience}，定价策略是 ${pricing}。\n\n目前刚上线 v1.0，欢迎大家拍砖提建议！评论区抽 10 位 V 友送 Pro 兑换码，感谢支持 🙏`,
    reddit: `Title: I built ${name} because ${tagline.toLowerCase()} — looking for honest feedback\n\nHey r/SideProject,\n\n${story}\n\nSo I shipped ${name} (${url}) specifically for ${audience}.\n\nPricing: ${pricing}.\n\nWould love to hear what feels confusing, missing, or unnecessary. Roasting is welcome!`,
    xThread: `1/ After weeks of building in public, I just launched ${name} 🚀\n\n${tagline}\n\nBuilt for ${audience}.\n\n2/ Why I built it:\n${story}\n\n3/ Try it live (${pricing}) & let me know what you think:\n${url}\n\n#buildinpublic #indiehackers`,
    jike: `上线了我的新作品「${name}」🚀\n\n一句话介绍：${tagline}\n\n做它的契机很简单：${story}\n\n面向人群：${audience}｜定价：${pricing}\n\n欢迎即友体验并提建议，每一条反馈我都会认真改 👉 ${url}`,
  };
}

export async function POST(request: Request) {
  const supabase = await createServerSupabase();
  const { data: auth } = (await supabase?.auth.getUser()) ?? { data: null };
  if (!auth?.user) {
    return NextResponse.json(
      { error: "Please sign in to generate AI launch copy." },
      { status: 401 }
    );
  }

  const [viewerPlan, isAdmin] = await Promise.all([
    getViewerPlan(),
    Promise.resolve(isAdminEmail(auth.user.email)),
  ]);
  const isPro = viewerPlan === "pro" || viewerPlan === "lifetime" || isAdmin;
  const todayKey = `${auth.user.id}:${new Date().toISOString().slice(0, 10)}`;

  try {
    const json = await request.json();
    const parsed = LaunchGenSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a product name and short tagline." },
        { status: 400 }
      );
    }

    if (!isPro) {
      const rl = await consumeRateLimit({
        scope: "launch_copy",
        key: todayKey,
        limit: FREE_LAUNCH_COPY_DAILY,
        windowSeconds: 86400,
      });
      if (!rl.allowed) {
        return NextResponse.json(
          {
            error:
              "Free tier includes 2 AI launch copy generations per day. Upgrade to Pro ($5/mo or $39 Lifetime) for unlimited 6-platform launch packs.",
            requiresPro: true,
          },
          { status: 402 }
        );
      }
    }

    const input = parsed.data;
    const apiKey = process.env.DEEPSEEK_API_KEY;
    const baseUrl = (
      process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com"
    ).replace(/\/$/, "");

    if (!apiKey) {
      return NextResponse.json({
        provider: "template",
        pack: buildFallbackPack(input),
      });
    }

    const prompt = `You are a world-class indie hacker growth strategist who has launched #1 products on Product Hunt, Hacker News, V2EX, Reddit, X, and Jike.

Generate a native, authentic, zero-cringe 6-platform launch copy pack for this product:
- Product Name: ${input.productName}
- URL: ${input.url || "(not provided yet)"}
- Tagline: ${input.tagline}
- Target Audience: ${input.targetAudience || "indie makers & builders"}
- Pricing: ${input.pricing || "Freemium"}
- Founder Story / Key Hook: ${input.story || "Built to scratch my own itch"}
- Maker Name: ${input.makerName || "Founder"}

Return ONLY valid JSON with these exact keys (no markdown fences):
{
  "productHuntTagline": "Punchy English tagline strictly under 60 characters",
  "productHuntComment": "Authentic maker first comment in English (100-150 words, problem -> solution -> invite feedback)",
  "showHn": "Show HN title + humble technical body in English (no buzzwords)",
  "v2ex": "V2EX 分享创造 post in Chinese (标题 + 真诚背景 + 功能亮点 + V友福利/求拍砖)",
  "reddit": "r/SideProject post in English (problem-first title + concise story + feedback ask)",
  "xThread": "3-tweet X launch thread in English with #buildinpublic",
  "jike": "即刻/小红书 独立开发发布动态（中文，接地气、有痛点共鸣、带表情与链接）"
}`;

    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        temperature: 0.75,
        messages: [
          {
            role: "system",
            content:
              "Return strictly valid JSON only with the 7 requested string keys.",
          },
          { role: "user", content: prompt },
        ],
      }),
    });

    if (!res.ok) {
      return NextResponse.json({
        provider: "template",
        pack: buildFallbackPack(input),
      });
    }

    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const raw = data.choices?.[0]?.message?.content?.trim() || "";
    const cleaned = raw
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    try {
      const parsedPack = JSON.parse(cleaned) as Partial<LaunchCopyPack>;
      const fallback = buildFallbackPack(input);
      return NextResponse.json({
        provider: "deepseek",
        pack: {
          productHuntTagline:
            parsedPack.productHuntTagline || fallback.productHuntTagline,
          productHuntComment:
            parsedPack.productHuntComment || fallback.productHuntComment,
          showHn: parsedPack.showHn || fallback.showHn,
          v2ex: parsedPack.v2ex || fallback.v2ex,
          reddit: parsedPack.reddit || fallback.reddit,
          xThread: parsedPack.xThread || fallback.xThread,
          jike: parsedPack.jike || fallback.jike,
        },
      });
    } catch {
      return NextResponse.json({
        provider: "template",
        pack: buildFallbackPack(input),
      });
    }
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Failed to generate launch copy.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
