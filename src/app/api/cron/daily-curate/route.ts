import { NextResponse } from "next/server";
import { CURATED_MAKERS } from "@/data/curated-makers";
import { getAdminEmails, isAdminEmail } from "@/lib/admin";
import { getServiceSupabase } from "@/lib/billing";
import { sendDailyCurateReportEmail } from "@/lib/email";
import { createServerSupabase } from "@/lib/supabase/server";
import { slugifyUsername } from "@/lib/utils";
import type { StoryCategory } from "@/types/profile";

export const maxDuration = 60;

interface Candidate {
  sourceName: string;
  sourceId: string;
  title: string;
  productUrl: string;
  discussionUrl: string;
  author: string;
  points: number;
  comments: number;
  rawText: string;
  score: number;
}

const BLOCKED_HOSTS = new Set([
  "news.ycombinator.com",
  "twitter.com",
  "x.com",
  "youtube.com",
  "www.youtube.com",
  "youtu.be",
  "reddit.com",
  "www.reddit.com",
  "medium.com",
  "arxiv.org",
  "en.wikipedia.org",
  "nytimes.com",
  "techcrunch.com",
]);

function normalizeHost(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  try {
    const u = new URL(rawUrl.startsWith("http") ? rawUrl : `https://${rawUrl}`);
    return u.hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return null;
  }
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchHnShowCandidates(): Promise<Candidate[]> {
  try {
    const res = await fetch(
      "https://hn.algolia.com/api/v1/search_by_date?tags=show_hn&numericFilters=points>25&hitsPerPage=30",
      {
        headers: { "User-Agent": "indiehackers.cv-daily-curator/1.0" },
        signal: AbortSignal.timeout(8000),
      }
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      hits?: {
        objectID?: string;
        title?: string;
        url?: string;
        author?: string;
        points?: number;
        num_comments?: number;
        story_text?: string;
      }[];
    };

    const list: Candidate[] = [];
    for (const h of data.hits ?? []) {
      if (!h.url || !h.title || !h.objectID) continue;
      const host = normalizeHost(h.url);
      if (!host || BLOCKED_HOSTS.has(host)) continue;

      const cleanTitle = h.title.replace(/^Show HN:\s*/i, "").trim();
      const rawText = stripHtml(h.story_text || "");
      const points = Number(h.points || 0);
      const comments = Number(h.num_comments || 0);
      const combined = `${cleanTitle} ${rawText}`.toLowerCase();

      let score = Math.min(points, 300) / 4 + Math.min(comments, 150) / 4;
      if (/\b(mrr|arr|revenue|paying|customers|saas|stripe|bootstrapped|indie|\$\d)/i.test(combined)) {
        score += 40;
      }
      if (!host.includes("github.com") && !host.includes("github.io")) {
        score += 18;
      }
      if (rawText.length > 80) score += 12;

      list.push({
        sourceName: "Show HN",
        sourceId: `hn-${h.objectID}`,
        title: cleanTitle,
        productUrl: h.url,
        discussionUrl: `https://news.ycombinator.com/item?id=${h.objectID}`,
        author: h.author || "Indie Founder",
        points,
        comments,
        rawText,
        score,
      });
    }
    return list;
  } catch {
    return [];
  }
}

async function fetchRedditCandidates(): Promise<Candidate[]> {
  const subs = ["SaaS", "SideProject"];
  const list: Candidate[] = [];
  for (const sub of subs) {
    try {
      const res = await fetch(
        `https://www.reddit.com/r/${sub}/top.json?t=week&limit=15`,
        {
          headers: { "User-Agent": "indiehackers.cv-daily-curator/1.0" },
          signal: AbortSignal.timeout(5000),
        }
      );
      if (!res.ok) continue;
      const json = (await res.json()) as {
        data?: {
          children?: {
            data?: {
              id?: string;
              title?: string;
              selftext?: string;
              url?: string;
              permalink?: string;
              author?: string;
              ups?: number;
              num_comments?: number;
            };
          }[];
        };
      };

      for (const child of json.data?.children ?? []) {
        const d = child.data;
        if (!d?.id || !d.title || (d.ups ?? 0) < 20) continue;
        const text = (d.selftext || "").trim();
        const urlMatch = `${d.url || ""} ${text}`.match(
          /https?:\/\/[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(?:\/[^\s)\]"']*)?/
        );
        const productUrl = urlMatch?.[0] || "";
        const host = normalizeHost(productUrl);
        if (!host || BLOCKED_HOSTS.has(host)) continue;

        const combined = `${d.title} ${text}`.toLowerCase();
        let score = Math.min(d.ups || 0, 300) / 4 + Math.min(d.num_comments || 0, 150) / 4;
        if (/\b(mrr|arr|revenue|paying|customers|launched|saas|\$\d)/i.test(combined)) {
          score += 55;
        }
        if (text.length > 200) score += 15;

        list.push({
          sourceName: `Reddit r/${sub}`,
          sourceId: `reddit-${d.id}`,
          title: d.title,
          productUrl,
          discussionUrl: d.permalink
            ? `https://www.reddit.com${d.permalink}`
            : productUrl,
          author: d.author || "Indie Maker",
          points: d.ups || 0,
          comments: d.num_comments || 0,
          rawText: text.slice(0, 2200),
          score,
        });
      }
    } catch {
      // Reddit often blocks datacenter IPs; HN fallback covers daily runs reliably
    }
  }
  return list;
}

async function fetchHnItemDetails(objectId: string): Promise<string> {
  try {
    const res = await fetch(`https://hn.algolia.com/api/v1/items/${objectId}`, {
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return "";
    const item = (await res.json()) as {
      text?: string;
      children?: { author?: string; text?: string }[];
    };
    const parts: string[] = [];
    if (item.text) {
      parts.push(`Founder Post: ${stripHtml(item.text).slice(0, 1200)}`);
    }
    const comments = (item.children ?? [])
      .filter((c) => c.text)
      .slice(0, 5)
      .map((c) => `${c.author || "user"}: ${stripHtml(c.text || "").slice(0, 320)}`);
    if (comments.length > 0) {
      parts.push(`Top Community Q&A:\n${comments.join("\n")}`);
    }
    return parts.join("\n\n");
  } catch {
    return "";
  }
}

async function fetchWebsiteExcerpt(url: string): Promise<string> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "indiehackers.cv-daily-curator/1.0" },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return "";
    const html = await res.text();
    const title = html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.trim() || "";
    const desc =
      html.match(
        /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i
      )?.[1] || "";
    const body = html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 1800);
    return `Website Title: ${title}\nMeta Description: ${desc}\nExcerpt: ${body}`;
  } catch {
    return "";
  }
}

async function authorizeCronOrAdmin(request: Request): Promise<boolean> {
  const secret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get("authorization");
  if (secret && authHeader === `Bearer ${secret}`) {
    return true;
  }

  // Allow signed-in site admins to trigger manual run from Dashboard
  const supabase = await createServerSupabase();
  if (supabase) {
    const { data } = await supabase.auth.getUser();
    if (data.user && isAdminEmail(data.user.email)) {
      return true;
    }
  }

  // If CRON_SECRET is not set yet, allow Vercel Cron header
  if (!secret && request.headers.get("x-vercel-cron")) {
    return true;
  }

  return false;
}

async function runDailyCurate(request: Request) {
  const allowed = await authorizeCronOrAdmin(request);
  if (!allowed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = getServiceSupabase();
  if (!admin) {
    return NextResponse.json(
      { error: "Supabase service credentials not configured." },
      { status: 503 }
    );
  }

  // 1. Gather existing hosts & slugs for strict deduplication
  const existingHosts = new Set<string>();
  const existingSlugs = new Set<string>();

  for (const m of CURATED_MAKERS) {
    const h = normalizeHost(m.website);
    if (h) existingHosts.add(h);
    if (m.story?.slug) existingSlugs.add(m.story.slug);
    for (const p of m.products) {
      const ph = normalizeHost(p.url);
      if (ph) existingHosts.add(ph);
    }
  }

  const { data: existingDb } = await admin
    .from("curated_stories")
    .select("slug, website")
    .limit(500);

  for (const row of existingDb ?? []) {
    if (row.slug) existingSlugs.add(row.slug);
    const h = normalizeHost(row.website);
    if (h) existingHosts.add(h);
  }

  // 2. Fetch fresh real candidates from Show HN & Reddit
  const [hnList, redditList] = await Promise.all([
    fetchHnShowCandidates(),
    fetchRedditCandidates(),
  ]);

  const candidates = [...hnList, ...redditList]
    .filter((c) => {
      const host = normalizeHost(c.productUrl);
      if (!host) return false;
      if (host === "github.com") {
        // Deduplicate by full repo path slug instead of host
        const pathSlug = slugifyUsername(c.productUrl.replace(/^https?:\/\/github\.com\//i, ""));
        return !existingSlugs.has(pathSlug);
      }
      return !existingHosts.has(host);
    })
    .sort((a, b) => b.score - a.score);

  if (candidates.length === 0) {
    return NextResponse.json({
      ok: true,
      skipped: true,
      reason: "No fresh uncollected high-signal candidates found right now.",
    });
  }

  const winner = candidates[0];
  const [websiteExcerpt, hnExtra] = await Promise.all([
    fetchWebsiteExcerpt(winner.productUrl),
    winner.sourceId.startsWith("hn-")
      ? fetchHnItemDetails(winner.sourceId.replace(/^hn-/, ""))
      : Promise.resolve(""),
  ]);

  // 3. Generate structured bilingual case study via DeepSeek
  const apiKey = process.env.DEEPSEEK_API_KEY;
  const baseUrl = (
    process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com"
  ).replace(/\/$/, "");

  const hostLabel =
    normalizeHost(winner.productUrl)?.split(".")[0] || winner.title.slice(0, 24);
  const fallbackProductName =
    winner.title.split(/[–—:-]/)[0]?.trim().slice(0, 48) || hostLabel;
  const fallbackSlug =
    slugifyUsername(`${winner.author}-${fallbackProductName}`) ||
    `daily-${Date.now()}`;

  let draft = {
    slug: fallbackSlug,
    makerUsername: slugifyUsername(winner.author) || "indiemaker",
    makerName: winner.author,
    makerLocation: "Remote",
    xHandle: "",
    website: winner.productUrl,
    totalMrr: 0,
    category: "ship_fast" as StoryCategory,
    readTimeMinutes: 5,
    headlineEn: `${fallbackProductName}: How ${winner.author} Shipped a Focused Indie Product on ${winner.sourceName}`,
    headlineZh: `${fallbackProductName}：独立开发者 ${winner.author} 如何凭单点痛点在 ${winner.sourceName} 获 ${winner.points}+ 高赞`,
    summaryEn: `${winner.title}. Launched on ${winner.sourceName} with ${winner.points} upvotes and ${winner.comments} comments.`,
    summaryZh: `${winner.title}。在 ${winner.sourceName} 收获 ${winner.points}+ 点赞与 ${winner.comments} 条真实讨论的独立产品拆解。`,
    howFirstDollarEn: `Validated directly in public on ${winner.sourceName} (${winner.points} upvotes), converting early adopters who felt the exact workflow pain point.`,
    howFirstDollarZh: `在 ${winner.sourceName} 公开发布验证刚需（获 ${winner.points}+ 赞），从高频痛点切入拿下第一批种子与付费用户。`,
    featuredQuoteEn: "Build something sharp enough that users understand the value in 10 seconds.",
    featuredQuoteZh: "把产品打磨到用户 10 秒内就能看懂价值，分发才会事半功倍。",
    growthPlaybook: [
      {
        en: `Launched directly on ${winner.sourceName} with a working live demo and transparent founder notes.`,
        zh: `带着可立即体验的线上 Demo 与坦诚的技术复盘直接首发 ${winner.sourceName}。`,
      },
      {
        en: "Replied thoroughly to technical & pricing questions in the launch thread to convert skeptics into early users.",
        zh: "在评论区逐条回应定价、架构与竞品对比问题，将围观开发者转化为早期用户。",
      },
      {
        en: "Focused tightly on one clear developer/creator pain point with minimal onboarding friction.",
        zh: "聚焦单一刚需场景，大幅降低上手门槛，靠口碑自然扩散。",
      },
    ],
    beginnerTakeaways: [
      {
        en: "Lead with a live interactive demo or concrete screenshot instead of vague marketing slogans.",
        zh: "首发直接放可上手的 Demo 或效果对比图，远比空洞口号更能拿赞。",
      },
      {
        en: "Launch early in niche builder communities to validate both messaging and willingness to pay.",
        zh: "尽早在垂直开发者社区公开发布，用真实反馈校准定位和定价。",
      },
      {
        en: "Turn launch thread Q&A directly into your landing page FAQ and comparison SEO pages.",
        zh: "把发布帖里大家问得最多的问题直接沉淀为官网 FAQ 和 SEO 内容。",
      },
    ],
    keyMetrics: [
      {
        label: { en: "Launch Traction", zh: "首发热度" },
        value: `${winner.points} pts · ${winner.comments} comments`,
      },
      {
        label: { en: "Source", zh: "发现渠道" },
        value: winner.sourceName,
      },
      {
        label: { en: "Team", zh: "团队规模" },
        value: "Indie / Small",
      },
    ],
    products: [
      {
        id: slugifyUsername(fallbackProductName) || "prod-1",
        name: fallbackProductName,
        icon: "🚀",
        url: winner.productUrl,
        mrr: 0,
        status: "active",
        launchedYear: new Date().getFullYear(),
        tagline: {
          en: winner.title.slice(0, 120),
          zh: winner.title.slice(0, 120),
        },
        techStack: ["Web", "SaaS"],
      },
    ],
    techStack: ["TypeScript", "Next.js", "PostgreSQL"],
    promoXhs: `今日份独立开发好项目拆解来啦 🚀\n${fallbackProductName} 在 ${winner.sourceName} 收获 ${winner.points}+ 高赞！\n它切入的痛点非常精准，完整中英文拆解 + 冷启动打法已收录：indiehackers.cv/stories/${fallbackSlug}`,
    promoJike: `今天自动拆解了一个在 ${winner.sourceName} 拿到 ${winner.points}+ 赞的新独立项目「${fallbackProductName}」(${winner.productUrl})，切入点很克制、很有启发。完整冷启动与产品拆解：indiehackers.cv/stories/${fallbackSlug}`,
    promoX: `Just broke down ${fallbackProductName} (${winner.points}+ pts on ${winner.sourceName}) — sharp niche positioning & launch playbook live on indiehackers.cv/stories/${fallbackSlug} 🚀`,
  };

  let provider = "template";

  if (apiKey) {
    const prompt = `You are the editor-in-chief of indiehackers.cv (a bilingual Starter Story + Profitable Indie Projects database).
Write a factual, high-signal, bilingual (English + Chinese) teardown of the real indie product below.

CRITICAL HONESTY RULES:
- Base every claim strictly on the provided source text and website excerpt.
- If exact MRR/revenue is explicitly stated in the source, extract it as an integer USD amount in "totalMrr" and in "products[0].mrr".
- If MRR is NOT disclosed in the source, set "totalMrr": 0 and "products[0].mrr": 0 — DO NOT invent fake MRR numbers! Instead highlight real traction metrics (e.g. "${winner.points}+ ${winner.sourceName} pts", pricing model, open-source stars, or launch speed) in "keyMetrics".
- Category must be one of: "solo_millionaire" | "ai_pivot" | "ship_fast" | "seo_growth" | "micro_saas_exit".

Source metadata:
- Platform: ${winner.sourceName} (${winner.points} upvotes, ${winner.comments} comments)
- Title: ${winner.title}
- Author Handle: ${winner.author}
- Product URL: ${winner.productUrl}
- Discussion URL: ${winner.discussionUrl}

Raw post & discussion:
${winner.rawText}
${hnExtra}

Live website excerpt:
${websiteExcerpt}

Return ONLY valid JSON with exact keys:
{
  "slug": "clean-url-slug-product-name-angle",
  "makerUsername": "lowercasehandle",
  "makerName": "Founder real name or handle",
  "makerLocation": "Location or Remote",
  "xHandle": "twitterhandle_or_empty",
  "website": "${winner.productUrl}",
  "totalMrr": 0,
  "category": "ship_fast",
  "readTimeMinutes": 5,
  "headlineEn": "Compelling, factual English headline",
  "headlineZh": "有数据、有吸引力的中文爆款标题（贴合独立开发者口味）",
  "summaryEn": "2 crisp factual English sentences",
  "summaryZh": "2 句精炼中文摘要，讲清解决什么痛点与亮点",
  "howFirstDollarEn": "Concrete English analysis of their launch, monetization model, and early user acquisition (60-100 words)",
  "howFirstDollarZh": "具体说明这款产品的变现模式、首发策略与早期获客路径（100-160字）",
  "featuredQuoteEn": "Sharp takeaway quote in English",
  "featuredQuoteZh": "一句值得收藏的中文金句",
  "growthPlaybook": [
    { "en": "Concrete tactic 1", "zh": "打法 1（具体可执行）" },
    { "en": "Concrete tactic 2", "zh": "打法 2（具体可执行）" },
    { "en": "Concrete tactic 3", "zh": "打法 3（具体可执行）" }
  ],
  "beginnerTakeaways": [
    { "en": "Actionable lesson 1", "zh": "新手可照搬的启发 1" },
    { "en": "Actionable lesson 2", "zh": "新手可照搬的启发 2" },
    { "en": "Actionable lesson 3", "zh": "新手可照搬的启发 3" }
  ],
  "keyMetrics": [
    { "label": { "en": "Community Traction", "zh": "首发热度" }, "value": "${winner.points}+ pts" },
    { "label": { "en": "Monetization", "zh": "变现模式" }, "value": "SaaS / Freemium" },
    { "label": { "en": "Category", "zh": "赛道方向" }, "value": "DevTool / AI" }
  ],
  "products": [
    {
      "id": "product-slug",
      "name": "Exact Product Name",
      "icon": "⚡",
      "url": "${winner.productUrl}",
      "mrr": 0,
      "status": "active",
      "launchedYear": ${new Date().getFullYear()},
      "tagline": { "en": "Crisp EN tagline", "zh": "一句话中文卖点" },
      "techStack": ["Next.js", "TypeScript"]
    }
  ],
  "techStack": ["TypeScript", "React"],
  "promoXhs": "小红书引流短文（带吸睛标题、痛点拆解、互动提问与 indiehackers.cv 链接）",
  "promoJike": "即刻独立开发圈口吻分享短文（自然、有干货、带链接）",
  "promoX": "Punchy English X post (<260 chars) summarizing the teardown with link"
}`;

    try {
      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "deepseek-chat",
          temperature: 0.6,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content: "Output strictly valid JSON only.",
            },
            { role: "user", content: prompt },
          ],
        }),
        signal: AbortSignal.timeout(25000),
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
        const ai = JSON.parse(cleaned) as Partial<typeof draft>;
        const validCategories: StoryCategory[] = [
          "solo_millionaire",
          "ai_pivot",
          "ship_fast",
          "seo_growth",
          "micro_saas_exit",
        ];
        const safeCategory = validCategories.includes(
          ai.category as StoryCategory
        )
          ? (ai.category as StoryCategory)
          : draft.category;

        let safeSlug = slugifyUsername(ai.slug || draft.slug) || draft.slug;
        if (existingSlugs.has(safeSlug)) {
          safeSlug = `${safeSlug}-${Date.now().toString().slice(-4)}`;
        }

        draft = {
          ...draft,
          ...ai,
          slug: safeSlug,
          category: safeCategory,
          website: winner.productUrl,
          makerUsername:
            slugifyUsername(ai.makerUsername || draft.makerUsername) ||
            draft.makerUsername,
          totalMrr:
            typeof ai.totalMrr === "number" && ai.totalMrr >= 0
              ? Math.round(ai.totalMrr)
              : 0,
        };
        provider = "deepseek";
      }
    } catch {
      // keep clean structured fallback draft
    }
  }

  // Ensure slug uniqueness & exact links inside promo captions
  if (existingSlugs.has(draft.slug)) {
    draft.slug = `${draft.slug}-${Date.now().toString().slice(-4)}`;
  }

  const { error: insertErr } = await admin.from("curated_stories").upsert(
    {
      slug: draft.slug,
      maker_username: draft.makerUsername,
      maker_name: draft.makerName,
      maker_location: draft.makerLocation,
      x_handle: draft.xHandle || null,
      website: draft.website || winner.productUrl,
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

  if (insertErr) {
    return NextResponse.json(
      { error: `Failed to save story: ${insertErr.message}` },
      { status: 500 }
    );
  }

  const mainProductName =
    draft.products?.[0]?.name || fallbackProductName;

  // 4. Email admin the published link + ready-to-post XHS/Jike/X promo captions
  const emailRes = await sendDailyCurateReportEmail({
    adminEmails: getAdminEmails(),
    slug: draft.slug,
    makerName: draft.makerName,
    productName: mainProductName,
    headlineZh: draft.headlineZh,
    summaryZh: draft.summaryZh,
    sourceName: winner.sourceName,
    sourceUrl: winner.discussionUrl,
    mrr: draft.totalMrr,
    promoXhs: draft.promoXhs,
    promoJike: draft.promoJike,
    promoX: draft.promoX,
  }).catch(() => ({ sent: false }));

  return NextResponse.json({
    ok: true,
    provider,
    source: winner.sourceName,
    sourceUrl: winner.discussionUrl,
    productUrl: winner.productUrl,
    slug: draft.slug,
    storyUrl: `/stories/${draft.slug}`,
    headlineZh: draft.headlineZh,
    headlineEn: draft.headlineEn,
    adminEmailed: emailRes.sent,
    ranAt: new Date().toISOString(),
  });
}

export async function GET(request: Request) {
  return runDailyCurate(request);
}

export async function POST(request: Request) {
  return runDailyCurate(request);
}
