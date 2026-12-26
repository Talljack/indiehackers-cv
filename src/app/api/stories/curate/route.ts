import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/admin";
import { getServiceSupabase } from "@/lib/billing";
import { slugifyUsername } from "@/lib/utils";
import type { StoryCategory } from "@/types/profile";

const CurateSchema = z.object({
  sourceUrl: z.string().max(400).optional(),
  rawNotes: z.string().min(10).max(8000),
  makerName: z.string().max(80).optional(),
  productName: z.string().max(80).optional(),
  mrr: z.number().min(0).max(50_000_000).optional(),
  category: z
    .enum([
      "solo_millionaire",
      "ai_pivot",
      "ship_fast",
      "seo_growth",
      "micro_saas_exit",
    ])
    .optional(),
  publish: z.boolean().optional(),
});

async function fetchPageSnippet(url: string): Promise<string> {
  try {
    const normalized = url.startsWith("http") ? url : `https://${url}`;
    const { safeFetchPublicUrl } = await import("@/lib/auth-guard");
    const { response: res } = await safeFetchPublicUrl(
      normalized,
      {
        headers: { "User-Agent": "indiehackers.cv-curator/1.0" },
        signal: AbortSignal.timeout(5000),
      },
      2
    );
    if (!res.ok) return "";
    const html = await res.text();
    const title = html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.trim() || "";
    const desc =
      html.match(
        /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i
      )?.[1] || "";
    const text = html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 1800);
    return `Page Title: ${title}\nMeta Description: ${desc}\nBody Excerpt: ${text}`;
  } catch {
    return "";
  }
}

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabase();
    const authResult = supabase ? await supabase.auth.getUser() : null;
    const authUser = authResult?.data?.user ?? null;

    if (!authUser || !isAdminEmail(authUser.email)) {
      return NextResponse.json(
        {
          error:
            "Admin access required to curate or publish stories directly. Community makers can submit at /submit.",
          publishError:
            "Only site admins can publish directly to /stories. Please use /submit.",
          published: false,
        },
        { status: 403 }
      );
    }

    const json = await request.json();
    const parsed = CurateSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide at least a short note or interview excerpt (10+ chars)." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const fetchedSnippet = input.sourceUrl
      ? await fetchPageSnippet(input.sourceUrl)
      : "";

    const apiKey = process.env.DEEPSEEK_API_KEY;
    const baseUrl = (
      process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com"
    ).replace(/\/$/, "");

    const defaultMaker = input.makerName?.trim() || "Indie Founder";
    const defaultProduct = input.productName?.trim() || "Micro-SaaS Product";
    const defaultMrr = input.mrr ?? 3500;
    const defaultCategory: StoryCategory = input.category || "ship_fast";
    const baseSlug =
      slugifyUsername(`${defaultMaker}-${defaultProduct}`) ||
      `story-${Date.now()}`;

    let draft = {
      slug: baseSlug,
      makerUsername: slugifyUsername(defaultMaker) || "founder",
      makerName: defaultMaker,
      makerLocation: "Remote",
      xHandle: "",
      website: input.sourceUrl || "",
      totalMrr: defaultMrr,
      category: defaultCategory,
      readTimeMinutes: 5,
      headlineEn: `How ${defaultMaker} Built ${defaultProduct} to $${defaultMrr.toLocaleString()}/mo Solo`,
      headlineZh: `${defaultMaker} 如何单人做出月入 $${defaultMrr.toLocaleString()} 的 ${defaultProduct}`,
      summaryEn: input.rawNotes.slice(0, 220),
      summaryZh: input.rawNotes.slice(0, 220),
      howFirstDollarEn:
        "Validated the sharp pain point directly in niche communities and closed the first paying users within 2 weeks of launching MVP.",
      howFirstDollarZh:
        "在垂直社区验证真实刚需痛点，MVP 上线两周内拿下第一批付费用户。",
      featuredQuoteEn: "Ship small, talk to paying users every week, and double down on what converts.",
      featuredQuoteZh: "小步快跑上线，每周和付费用户沟通，把跑通的渠道放大十倍。",
      growthPlaybook: [
        {
          en: "Focused on one clear workflow pain point instead of building an all-in-one platform.",
          zh: "聚焦一个高频刚需痛点，而不是一开始就做大而全的平台。",
        },
        {
          en: "Published build-in-public updates and comparison SEO pages to capture high-intent traffic.",
          zh: "结合 Build in Public 动态与对比型 SEO 长尾页持续获取高意向流量。",
        },
        {
          en: "Switched from free-forever users to clear value-based subscription pricing.",
          zh: "果断收紧免费滥用，转向清晰的价值订阅定价，MRR 迅速爬坡。",
        },
      ],
      beginnerTakeaways: [
        {
          en: "Charge from Day 1 so you validate willingness to pay, not polite compliments.",
          zh: "第一天就接好收款，用真金白银而不是口头夸赞来验证需求。",
        },
        {
          en: "Pick a distribution channel before writing the first line of code.",
          zh: "写第一行代码前先想好怎么触达前 100 个用户。",
        },
        {
          en: "Keep the tech stack boring so 70% of your time goes into marketing.",
          zh: "保持技术栈简单无聊，把 70% 的时间花在分发和用户反馈上。",
        },
      ],
      keyMetrics: [
        {
          label: { en: "Monthly Revenue", zh: "月收入 MRR" },
          value: `$${defaultMrr.toLocaleString()}/mo`,
        },
        {
          label: { en: "Team Size", zh: "团队规模" },
          value: "1 Solo",
        },
        {
          label: { en: "Primary Channel", zh: "核心获客" },
          value: "SEO + Social",
        },
      ],
      products: [
        {
          id: slugifyUsername(defaultProduct) || "prod-1",
          name: defaultProduct,
          icon: "🚀",
          url: input.sourceUrl || "",
          mrr: defaultMrr,
          status: "active",
          launchedYear: new Date().getFullYear(),
          tagline: {
            en: input.rawNotes.slice(0, 120),
            zh: input.rawNotes.slice(0, 120),
          },
          techStack: ["Next.js", "Supabase", "Stripe"],
        },
      ],
      techStack: ["Next.js", "TypeScript", "Supabase", "Stripe"],
      promoXhs: `拆解一个狠人独立开发者：${defaultMaker} 单人做出 ${defaultProduct}，做到 $${defaultMrr.toLocaleString()}/月！完整冷启动打法与项目拆解已收录在 indiehackers.cv/stories/${baseSlug}`,
      promoJike: `刚拆解完 ${defaultMaker} 的独立项目「${defaultProduct}」（$${defaultMrr.toLocaleString()}/mo MRR），最值得抄的一点是聚焦单点痛点 + 强分发。完整中英文拆解看 indiehackers.cv/stories/${baseSlug}`,
      promoX: `Just broke down how ${defaultMaker} grew ${defaultProduct} to $${defaultMrr.toLocaleString()}/mo solo — full growth playbook & takeaways live on indiehackers.cv/stories/${baseSlug} 🚀`,
    };

    let provider = "template";

    if (apiKey) {
      const prompt = `You are the editor-in-chief of indiehackers.cv (a bilingual Starter Story + Profitable Indie Projects database).
Extract and write a rich, concrete, bilingual (English + Chinese) founder case study & project record from the source below.

Input metadata:
- Source URL: ${input.sourceUrl || "N/A"}
- Hint Maker Name: ${input.makerName || "Extract from text"}
- Hint Product Name: ${input.productName || "Extract from text"}
- Hint MRR (USD): ${input.mrr ?? "Extract from text as integer"}
- Hint Category: ${input.category || "Choose best from: solo_millionaire | ai_pivot | ship_fast | seo_growth | micro_saas_exit"}

Raw notes / interview:
${input.rawNotes}

${fetchedSnippet ? `Fetched webpage excerpt:\n${fetchedSnippet}` : ""}

Return ONLY valid JSON (no markdown fences) with this exact structure:
{
  "slug": "url-friendly-slug-like-founder-product-growth",
  "makerUsername": "lowercasehandle",
  "makerName": "Founder Name",
  "makerLocation": "City / Remote",
  "xHandle": "twitterhandle_without_at_or_empty",
  "website": "https://...",
  "totalMrr": 5000,
  "category": "ship_fast",
  "readTimeMinutes": 5,
  "headlineEn": "Compelling English case study title with real numbers",
  "headlineZh": "有数据、有吸引力的中文爆款标题",
  "summaryEn": "2-sentence crisp English summary",
  "summaryZh": "2 句精炼中文核心摘要",
  "howFirstDollarEn": "Concrete English breakdown of how they got their first paying customers (60-100 words)",
  "howFirstDollarZh": "具体说明他们如何拿到第一批付费用户（100-160字）",
  "featuredQuoteEn": "Memorable founder insight quote in English",
  "featuredQuoteZh": "一句值得收藏的中文金句",
  "growthPlaybook": [
    { "en": "Step 1 concrete channel & tactic", "zh": "步骤 1 具体获客打法" },
    { "en": "Step 2 concrete tactic", "zh": "步骤 2 具体打法" },
    { "en": "Step 3 concrete tactic", "zh": "步骤 3 具体打法" }
  ],
  "beginnerTakeaways": [
    { "en": "Actionable takeaway 1", "zh": "新手可直接照搬的建议 1" },
    { "en": "Actionable takeaway 2", "zh": "新手可直接照搬的建议 2" },
    { "en": "Actionable takeaway 3", "zh": "新手可直接照搬的建议 3" }
  ],
  "keyMetrics": [
    { "label": { "en": "MRR", "zh": "月收入" }, "value": "$5k/mo" },
    { "label": { "en": "Team", "zh": "团队" }, "value": "Solo" },
    { "label": { "en": "Top Channel", "zh": "核心渠道" }, "value": "SEO" }
  ],
  "products": [
    {
      "id": "product-slug",
      "name": "Product Name",
      "icon": "⚡",
      "url": "https://...",
      "mrr": 5000,
      "status": "active",
      "launchedYear": 2025,
      "tagline": { "en": "Short EN pitch", "zh": "一句中文产品卖点" },
      "techStack": ["Next.js", "Stripe"]
    }
  ],
  "techStack": ["Next.js", "TypeScript", "Supabase", "Stripe"],
  "promoXhs": "小红书爆款引流文案（带标题、痛点钩子、数据亮点与 indiehackers.cv 引导）",
  "promoJike": "即刻独立开发圈分享文案（接地气、有干货、自然带链接）",
  "promoX": "Punchy English X post summarizing the teardown with link"
}`;

      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "deepseek-chat",
          temperature: 0.7,
          messages: [
            {
              role: "system",
              content: "Output strictly valid JSON only, no markdown fences.",
            },
            { role: "user", content: prompt },
          ],
        }),
      });

      if (res.ok) {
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
          const ai = JSON.parse(cleaned) as Partial<typeof draft>;
          draft = {
            ...draft,
            ...ai,
            slug: slugifyUsername(ai.slug || draft.slug) || draft.slug,
            makerUsername:
              slugifyUsername(ai.makerUsername || draft.makerUsername) ||
              draft.makerUsername,
            totalMrr:
              typeof ai.totalMrr === "number" ? ai.totalMrr : draft.totalMrr,
          };
          provider = "deepseek";
        } catch {
          // keep fallback draft
        }
      }
    }

    let published = false;
    let publishError: string | null = null;

    if (input.publish) {
      const db = getServiceSupabase() || supabase;
      if (db) {
        const { error } = await db.from("curated_stories").upsert(
          {
            created_by: authUser.id,
            slug: draft.slug,
            maker_username: draft.makerUsername,
            maker_name: draft.makerName,
            maker_location: draft.makerLocation,
            x_handle: draft.xHandle || null,
            website: draft.website || null,
            total_mrr: draft.totalMrr,
            category: draft.category,
            read_time_minutes: draft.readTimeMinutes,
            headline_en: draft.headlineEn,
            headline_zh: draft.headlineZh,
            summary_en: draft.summaryEn,
            summary_zh: draft.summaryZh,
            how_first_dollar_en: draft.howFirstDollarEn,
            how_first_dollar_zh: draft.howFirstDollarZh,
            featured_quote_en: draft.featuredQuoteEn,
            featured_quote_zh: draft.featuredQuoteZh,
            growth_playbook: draft.growthPlaybook,
            beginner_takeaways: draft.beginnerTakeaways,
            key_metrics: draft.keyMetrics,
            products: draft.products,
            tech_stack: draft.techStack,
            promo_xhs: draft.promoXhs,
            promo_jike: draft.promoJike,
            promo_x: draft.promoX,
            published: true,
          },
          { onConflict: "slug" }
        );
        if (error) {
          publishError = error.message;
        } else {
          published = true;
        }
      }
    }

    return NextResponse.json({
      provider,
      published,
      publishError,
      storyUrl: `/stories/${draft.slug}`,
      draft,
    });
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Failed to curate founder story.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
