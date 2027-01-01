import { NextResponse } from "next/server";
import { CURATED_MAKERS } from "@/data/curated-makers";
import { getNotifyEmails, isAdminEmail } from "@/lib/admin";
import { getServiceSupabase } from "@/lib/billing";
import {
  sendDailyCurateAlertEmail,
  sendDailyCurateReportEmail,
} from "@/lib/email";
import { createServerSupabase } from "@/lib/supabase/server";
import { runDailyToolkitCuration } from "@/lib/toolkit-curator";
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
  "substack.com",
  "huggingface.co",
  "replicate.com",
  "colab.research.google.com",
]);

const CODE_HOST_RE = /^(github\.com|gitlab\.com|codeberg\.org|npmjs\.com|pypi\.org|crates\.io)$/i;
const INTERVIEW_HOST_RE = /(^|\.)(indiehackers\.com|starterstory\.com|failory\.com)$/i;
const COMMERCIAL_RE =
  /\b(mrr|arr|revenue|paying|customers|saas|pricing|stripe|bootstrapped|indie|profit|profitable|subscription|lifetime|sold|acquired|exit|micro-saas|\$\d[\d,]*(?:k|\/mo|\/month|\/yr)?)\b/i;
const STRONG_MONETIZATION_RE =
  /\b(mrr|arr|revenue|paying customers|paid users|stripe|lemonsqueezy|paddle|subscription|lifetime deal|acquired|exit|\$\d[\d,]*(?:k|\/mo|\/month|\/yr))\b/i;
const CJK_RE = /[\u4e00-\u9fff]/;

function normalizeHost(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  try {
    const u = new URL(rawUrl.startsWith("http") ? rawUrl : `https://${rawUrl}`);
    return u.hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return null;
  }
}

function normalizeProductKey(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  try {
    const u = new URL(rawUrl.startsWith("http") ? rawUrl : `https://${rawUrl}`);
    const host = u.hostname.replace(/^www\./i, "").toLowerCase();
    if (CODE_HOST_RE.test(host) || INTERVIEW_HOST_RE.test(host)) {
      const segs = u.pathname
        .split("/")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 2);
      return segs.length > 0 ? `${host}/${segs.join("/")}` : host;
    }
    return host;
  } catch {
    return null;
  }
}

function cleanProductUrl(rawUrl: string): string {
  try {
    const u = new URL(rawUrl.startsWith("http") ? rawUrl : `https://${rawUrl}`);
    for (const k of Array.from(u.searchParams.keys())) {
      if (/^(via|ref|utm_|source|fbclid|gclid)/i.test(k)) {
        u.searchParams.delete(k);
      }
    }
    return u.toString().replace(/\/$/, "");
  } catch {
    return rawUrl;
  }
}

function slugifyStorySlug(raw: string): string {
  const clean = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (clean.length <= 64) return clean;
  return clean.slice(0, 64).replace(/-[^-]*$/, "") || clean.slice(0, 64);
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

async function fetchHnQuery(
  url: string,
  sourceName: string,
  baseBoost = 0
): Promise<Candidate[]> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "indiehackers.cv-daily-curator/2.0" },
      signal: AbortSignal.timeout(8000),
    });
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
      const combined = `${cleanTitle} ${rawText}`;
      const hasCommercial = COMMERCIAL_RE.test(combined);
      const hasStrongMonetization = STRONG_MONETIZATION_RE.test(combined);
      const hasProvenRevenue =
        /\$\s?\d[\d,.]*(?:k|m)?\s*(?:\/\s?mo|\/month|mrr|arr|revenue|profit|per month|in sales)|profitable|paying customers|first \$|crossed \$/i.test(
          combined
        );
      const isCodeRepo = CODE_HOST_RE.test(host);

      // Skip pure open-source code repos AND Day-1 launches without explicit proven revenue
      if (isCodeRepo && !hasProvenRevenue) continue;
      if (!hasProvenRevenue) continue;

      // Strongly favor proven-profitable indie products over unpriced Day-1 launches or OSS repos
      let score =
        baseBoost +
        Math.min(points, 200) / 5 +
        Math.min(comments, 120) / 5;

      if (hasProvenRevenue) score += 140;
      else if (hasStrongMonetization) score += 90;
      else if (hasCommercial) score += 55;
      if (!isCodeRepo) {
        score += 50;
      } else {
        score -= 40;
      }
      if (rawText.length > 80) score += 12;

      list.push({
        sourceName,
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

async function fetchHnCandidates(): Promise<Candidate[]> {
  const since90d = Math.floor(Date.now() / 1000) - 90 * 24 * 60 * 60;
  const [mrrShow, profitShow, revenueShow] = await Promise.all([
    fetchHnQuery(
      `https://hn.algolia.com/api/v1/search_by_date?tags=show_hn&query=MRR&numericFilters=points>12,created_at_i>${since90d}&hitsPerPage=15`,
      "Show HN (MRR)",
      65
    ),
    fetchHnQuery(
      `https://hn.algolia.com/api/v1/search_by_date?tags=show_hn&query=profitable&numericFilters=points>12,created_at_i>${since90d}&hitsPerPage=15`,
      "Show HN (Profitable)",
      55
    ),
    fetchHnQuery(
      `https://hn.algolia.com/api/v1/search_by_date?tags=show_hn&query=revenue&numericFilters=points>15,created_at_i>${since90d}&hitsPerPage=15`,
      "Show HN (Revenue)",
      50
    ),
  ]);

  const byId = new Map<string, Candidate>();
  for (const c of [...mrrShow, ...profitShow, ...revenueShow]) {
    const prev = byId.get(c.sourceId);
    if (!prev || c.score > prev.score) {
      byId.set(c.sourceId, c);
    }
  }
  return Array.from(byId.values());
}

async function fetchRedditCandidates(): Promise<Candidate[]> {
  const subs = ["SaaS", "SideProject", "indiehackers"];
  const list: Candidate[] = [];
  for (const sub of subs) {
    try {
      const res = await fetch(
        `https://www.reddit.com/r/${sub}/top.json?t=week&limit=15`,
        {
          headers: { "User-Agent": "indiehackers.cv-daily-curator/2.0" },
          signal: AbortSignal.timeout(4500),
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
        if (!d?.id || !d.title || (d.ups ?? 0) < 15) continue;
        const text = (d.selftext || "").trim();
        const urlMatch = `${d.url || ""} ${text}`.match(
          /https?:\/\/[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(?:\/[^\s)\]"']*)?/
        );
        const productUrl = urlMatch?.[0] || "";
        const host = normalizeHost(productUrl);
        if (!host || BLOCKED_HOSTS.has(host)) continue;

        const combined = `${d.title} ${text}`;
        const isCodeRepo = CODE_HOST_RE.test(host);
        if (isCodeRepo && !STRONG_MONETIZATION_RE.test(combined)) continue;

        let score =
          Math.min(d.ups || 0, 200) / 5 + Math.min(d.num_comments || 0, 120) / 5;
        if (STRONG_MONETIZATION_RE.test(combined)) score += 100;
        else if (COMMERCIAL_RE.test(combined)) score += 70;
        if (!isCodeRepo) score += 50;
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
      // Reddit often blocks datacenter IPs; HN covers reliably
    }
  }
  return list;
}

async function fetchTavilyRevenueCandidates(): Promise<Candidate[]> {
  const apiKey = process.env.TAVILY_API_KEY?.trim();
  if (!apiKey) return [];

  const dayIndex = Math.floor(Date.now() / 86_400_000);
  const queryPool = [
    `site:starterstory.com/stories solo founder SaaS "/month" OR "MRR"`,
    `site:failory.com/interview bootstrapped SaaS founder "MRR" OR "/month"`,
    `site:indiehackers.com/post "how I grew" OR "reached $" "MRR" solo SaaS`,
    `site:starterstory.com/stories micro-SaaS developer "$k/month"`,
    `site:failory.com/interview indie hacker profitable app revenue`,
    `site:indiehackers.com/article bootstrapped founder "MRR" SaaS`,
    `site:starterstory.com/stories chrome extension OR shopify app "/month" revenue`,
    `site:failory.com/interview solo developer mobile app OR ios "MRR" OR "/month"`,
    `site:indiehackers.com/post "sold my" OR "acquired" micro-saas "$" MRR`,
    `site:starterstory.com/stories AI tool OR developer tool "$k/month" bootstrapped`,
    `site:failory.com/interview B2B SaaS bootstrapped "$/month" customers`,
    `site:indiehackers.com/article solo founder "$k/mo" OR "ARR" profitable`,
  ];
  const queries = [
    queryPool[dayIndex % queryPool.length],
    queryPool[(dayIndex + 1) % queryPool.length],
    queryPool[(dayIndex + 2) % queryPool.length],
  ];

  const REVENUE_NUM_RE =
    /\$\s?\d[\d,.]*\s*(?:k|m)?\s*(?:\/\s?mo|\/month|mrr|arr|per month|a month|revenue)/i;
  const LISTICLE_RE =
    /\b(?:top\s+\d+|\d+\s+(?:best|profitable|ideas|examples|tools|micro-saas|startups|chrome extensions|founders)|best\s+micro[- ]?saas|saas\s+ideas|startup\s+ideas|roundup|listicle|ideas\s+for\s+solopreneurs|this\s+week\s+in|weekly\s+(?:roundup|digest|recap)|newsletter|revenue\s+report)\b/i;

  const list: Candidate[] = [];
  const seenUrls = new Set<string>();
  await Promise.all(
    queries.map(async (q) => {
      try {
        const res = await fetch("https://api.tavily.com/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            api_key: apiKey,
            query: q,
            include_domains: [
              "starterstory.com",
              "indiehackers.com",
              "failory.com",
            ],
            search_depth: "basic",
            max_results: 8,
          }),
          signal: AbortSignal.timeout(10000),
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          results?: {
            title?: string;
            url?: string;
            content?: string;
            score?: number;
          }[];
        };
        for (const item of data.results ?? []) {
          if (!item.url || !item.title || !item.content) continue;
          const clean = cleanProductUrl(item.url);
          if (seenUrls.has(clean)) continue;
          seenUrls.add(clean);
          const combined = `${item.title} ${item.content}`;
          if (!REVENUE_NUM_RE.test(combined)) continue;
          // Skip generic listicles, weekly digests, idea roundups & non-story directory pages
          if (LISTICLE_RE.test(item.title) || LISTICLE_RE.test(item.url)) {
            continue;
          }
          if (
            /\/ideas\/|\/blog\/|\/articles\/|\/best-|\/explore|\/cemetery/i.test(
              item.url
            )
          ) {
            continue;
          }
          const host = normalizeHost(item.url);
          if (!host) continue;
          list.push({
            sourceName: "Tavily (Proven MRR)",
            sourceId: `tavily-${host}-${item.title.slice(0, 24)}`,
            title: item.title.trim(),
            productUrl: clean,
            discussionUrl: clean,
            author: "Verified Indie Founder",
            points: Math.round((item.score || 0.8) * 100),
            comments: 10,
            rawText: item.content.slice(0, 2200),
            score: 260 + Math.round((item.score || 0.5) * 40),
          });
        }
      } catch {
        // non-blocking fallback
      }
    })
  );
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
      parts.push(`Founder Post: ${stripHtml(item.text).slice(0, 1400)}`);
    }
    const comments = (item.children ?? [])
      .filter((c) => c.text)
      .slice(0, 6)
      .map(
        (c) => `${c.author || "user"}: ${stripHtml(c.text || "").slice(0, 320)}`
      );
    if (comments.length > 0) {
      parts.push(`Top Community Q&A:\n${comments.join("\n")}`);
    }
    return parts.join("\n\n");
  } catch {
    return "";
  }
}

const PARKED_DOMAIN_RE =
  /location\.href\s*=\s*["']\/lander|sedoparking|parkingcrew|bodis\.com|afternic\.com|dan\.com\/buy-domain|hugedomains\.com|domain\s+is\s+for\s+sale|buy\s+this\s+domain|this\s+domain\s+may\s+be\s+for\s+sale/i;

async function fetchWebsiteAnalysis(url: string): Promise<{
  isLive: boolean;
  isParked: boolean;
  excerpt: string;
  hasMonetizationSignals: boolean;
  signalCount: number;
  signalsSummary: string;
}> {
  const host = normalizeHost(url) || "";
  const isCodeRepo = CODE_HOST_RE.test(host);
  try {
    const { safeFetchPublicUrl } = await import("@/lib/auth-guard");
    const { response: res } = await safeFetchPublicUrl(
      url,
      {
        headers: { "User-Agent": "indiehackers.cv-daily-curator/2.1" },
        signal: AbortSignal.timeout(4500),
      },
      2
    );
    if (!res.ok) {
      return {
        isLive: false,
        isParked: false,
        excerpt: "",
        hasMonetizationSignals: false,
        signalCount: 0,
        signalsSummary: "",
      };
    }
    const html = await res.text();
    const finalUrl = res.url || url;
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
      .slice(0, 2200);

    const isParked =
      /\/lander(?:[/?#]|$)/i.test(finalUrl) ||
      (PARKED_DOMAIN_RE.test(html) && body.length < 400);

    // Never treat code hosting platform chrome (e.g. GitHub's /pricing nav link) as product monetization
    const signals: string[] = [];
    if (!isCodeRepo && !isParked) {
      if (/href=["'][^"']*\/pricing\b|>\s*pricing\s*</i.test(html)) {
        signals.push("Pricing Page");
      }
      if (/\$\s?\d+(?:\.\d{1,2})?\s?(?:\/\s?mo|\/month|per month|\/yr|\/year|lifetime|one-time)/i.test(body)) {
        signals.push("Public Subscription/Lifetime Price");
      }
      if (/start free trial|upgrade to pro|buy now|subscribe now|choose a plan|pro plan|order now/i.test(body)) {
        signals.push("Commercial CTA");
      }
      if (/stripe\.com|lemonsqueezy|paddle|creem\.io|gumroad\.com/i.test(html)) {
        signals.push("Payment Gateway Detected");
      }
    }

    return {
      isLive: true,
      isParked,
      excerpt: `Website Title: ${title}\nMeta Description: ${desc}\nExcerpt: ${body}`,
      hasMonetizationSignals: signals.length > 0,
      signalCount: signals.length,
      signalsSummary: signals.join(" · "),
    };
  } catch {
    return {
      isLive: false,
      isParked: false,
      excerpt: "",
      hasMonetizationSignals: false,
      signalCount: 0,
      signalsSummary: "",
    };
  }
}

async function authorizeCronOrAdmin(request: Request): Promise<boolean> {
  const secret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get("authorization");
  if (secret && authHeader === `Bearer ${secret}`) {
    return true;
  }

  const supabase = await createServerSupabase();
  if (supabase) {
    const { data } = await supabase.auth.getUser();
    if (data.user && isAdminEmail(data.user.email)) {
      return true;
    }
  }

  return false;
}

async function curateWithDeepSeek(args: {
  candidate: Candidate;
  websiteExcerpt: string;
  monetizationSignals: string;
  hnExtra: string;
}) {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) return null;

  const baseUrl = (
    process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com"
  ).replace(/\/$/, "");

  const prompt = `You are the editor-in-chief of indiehackers.cv (a bilingual Profitable Indie Projects & Founder Playbooks database).
Analyze the real indie product below and produce a factual, high-signal bilingual teardown.

QUALITY & COMMERCIAL FIT GATE:
- Score "commercialRelevanceScore" from 1 to 10 based on how valuable this case is for indie hackers learning to build & monetize profitable products:
  - 9-10: Proven profitable solo / 1-2 person bootstrapped SaaS, micro-SaaS, iOS/macOS app, or extension — ESPECIALLY relatable $500-$5,000/mo (or early $500-$10k/mo) indie products launched from 0 followers with concrete first-50-user acquisition channels, pricing experiments, and reproducible tactics.
  - 7-8: Real commercial indie SaaS / micro-SaaS with explicit public pricing page or active paid plans + clear repeatable acquisition/pricing strategy (note: giant >$50k/mo celebrity or multi-year 10+ person companies should cap at 7-8 unless their $0->$1k cold-start tactics are unusually concrete).
  - 1-6 (REJECT): Blog listicles / "best micro-SaaS ideas" roundups / multi-product summary articles (MUST be ONE specific indie founder & their own software product!), unpriced Day-1 launches with no disclosed pricing or paying users, service agencies / SEO consultancies / freelance retainers / dropshipping e-commerce / paid video courses (MUST be a software product: SaaS, micro-SaaS, iOS/macOS app, browser extension, or dev API!), YC/VC-funded startups relying on investor/founder pedigree instead of reproducible tactics, pure open-source repos/CLIs, or hobby scripts. MUST score <= 5 if it's a roundup, agency/consultancy, course, e-commerce store, VC-backed startup, or lacks explicit pricing/paying customer proof!
- REPRODUCIBILITY RULE: Every item in "growthPlaybook" and "beginnerTakeaways" MUST be a concrete tactic an ordinary $0-MRR solo indie hacker can copy tomorrow (e.g., exact subreddit/Show HN/V2EX thread hook, specific SEO/comparison page structure, pricing anchor shift, free-tool funnel). NEVER write uncopyable filler like "leverage YC pedigree / previous startup network".
- HONESTY & REVENUE MATH RULE: Never invent fake MRR or pricing!
  - Extract exact integer "totalMrr" ONLY if monthly revenue (MRR / "/mo") is disclosed, OR if annual revenue (ARR / "/year") is disclosed convert it via Math.round(ARR / 12) (e.g. $60k ARR -> 5000; NEVER put ARR directly into totalMrr!).
  - If the product was sold/acquired for a disclosed amount (e.g. "sold for $150,000"), set "category": "micro_saas_exit", "products[0].status": "acquired", and "products[0].exitPrice": "$150k" (exact disclosed figure).
  - If neither revenue nor exit price is disclosed, set "totalMrr": 0 and score commercialRelevanceScore <= 5.
- PRODUCT URL RULE: If the source URL is an interview/article page (indiehackers.com, starterstory.com, failory.com), set "website" and "products[0].url" to the founder's ACTUAL product homepage URL (e.g. "https://unicornplatform.com") whenever mentioned in the text or well-known; NEVER leave an interview article URL when the real product domain is known.
- BILINGUAL & TERMINOLOGY RULE: Every "*Zh" field MUST be written in natural, idiomatic Chinese used by real indie developers (zero translationese!):
  - Keep standard industry terms in English: "AI Agent" (NEVER "AI 代理"), "SaaS", "MRR", "ARR", "SEO", "Pricing", "Show HN".
  - Translate "multiplayer" as "多人协作" (NEVER "多玩家"), "workflow" as "工作流", "freemium" as "免费增值".
  - Keep "promoX" under 220 characters (excluding URL) so it fits cleanly on X with the full story link.
- Category must be one of: "solo_millionaire" | "ai_pivot" | "ship_fast" | "seo_growth" | "micro_saas_exit".

Source metadata:
- Platform: ${args.candidate.sourceName} (${args.candidate.points} upvotes, ${args.candidate.comments} comments)
- Title: ${args.candidate.title}
- Author Handle: ${args.candidate.author}
- Product URL: ${args.candidate.productUrl}
- Discussion URL: ${args.candidate.discussionUrl}
- Detected Website Commercial Signals: ${args.monetizationSignals || "None detected"}

Raw post & discussion:
${args.candidate.rawText}
${args.hnExtra}

Live website excerpt:
${args.websiteExcerpt}

Return ONLY valid JSON with exact keys:
{
  "commercialRelevanceScore": 8,
  "monetizationSummary": "e.g. $19/mo SaaS with free tier",
  "slug": "clean-url-slug-product-name-angle",
  "makerUsername": "lowercasehandle",
  "makerName": "Founder real full name or public handle (NEVER use generic placeholders like 'ProductName Founder', 'Indie Founder', or 'Anonymous')",
  "makerLocation": "Location or Remote",
  "xHandle": "twitterhandle_or_empty",
  "website": "https://actual-product-homepage.com",
  "totalMrr": 0,
  "category": "ship_fast",
  "readTimeMinutes": 5,
  "headlineEn": "Compelling, factual English headline focused on the product & indie business angle",
  "headlineZh": "有数据、有商业洞察的中文爆款标题",
  "summaryEn": "2 crisp factual English sentences",
  "summaryZh": "2 句精炼中文摘要，讲清痛点、差异化与变现方式",
  "howFirstDollarEn": "Concrete English breakdown of monetization model, pricing, and early acquisition (60-100 words)",
  "howFirstDollarZh": "具体拆解定价模型、商业化路径与早期获客打法（100-160字）",
  "featuredQuoteEn": "Sharp founder/business insight quote in English",
  "featuredQuoteZh": "一句值得收藏的商业洞察中文金句",
  "growthPlaybook": [
    { "en": "Concrete tactic 1", "zh": "打法 1（具体可执行）" },
    { "en": "Concrete tactic 2", "zh": "打法 2（具体可执行）" },
    { "en": "Concrete tactic 3", "zh": "打法 3（具体可执行）" }
  ],
  "beginnerTakeaways": [
    { "en": "Actionable lesson 1", "zh": "新手可照搬的变现/产品启发 1" },
    { "en": "Actionable lesson 2", "zh": "新手可照搬的启发 2" },
    { "en": "Actionable lesson 3", "zh": "新手可照搬的启发 3" }
  ],
  "keyMetrics": [
    { "label": { "en": "Community Traction", "zh": "首发热度" }, "value": "${args.candidate.points}+ pts" },
    { "label": { "en": "Pricing / Model", "zh": "定价模式" }, "value": "SaaS / Freemium" },
    { "label": { "en": "Niche", "zh": "细分赛道" }, "value": "B2B / DevTool" }
  ],
  "products": [
    {
      "id": "product-slug",
      "name": "Exact Product Name",
      "icon": "⚡",
      "url": "https://actual-product-homepage.com",
      "mrr": 0,
      "exitPrice": "",
      "status": "active",
      "launchedYear": ${new Date().getFullYear()},
      "tagline": { "en": "Crisp EN tagline", "zh": "一句话中文卖点" },
      "techStack": ["Next.js", "TypeScript"]
    }
  ],
  "techStack": ["TypeScript", "Next.js"],
  "promoXhs": "小红书引流短文（带吸睛标题、商业拆解亮点与 indiehackers.cv 链接）",
  "promoJike": "即刻独立开发圈口吻分享短文（自然、有干货、带链接）",
  "promoX": "Punchy English X post (<260 chars) summarizing the teardown with link"
}`;

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "deepseek-chat",
      temperature: 0.25,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: "Output strictly valid JSON only." },
        { role: "user", content: prompt },
      ],
    }),
    signal: AbortSignal.timeout(25000),
  });

  if (!res.ok) return null;
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const raw = data.choices?.[0]?.message?.content?.trim() || "";
  const cleaned = raw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  return JSON.parse(cleaned) as Record<string, unknown>;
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

  const adminEmails = getNotifyEmails();
  const shouldNotify =
    new URL(request.url).searchParams.get("notify") !== "0";

  // 1. Gather existing product keys, slugs & product name/domain terms for strict deduplication (including unpublished rows)
  const existingProductKeys = new Set<string>();
  const existingSlugs = new Set<string>();
  const existingProductTerms = new Set<string>();
  const existingCompactTerms = new Set<string>();

  const GENERIC_TERMS = new Set([
    "app",
    "apps",
    "saas",
    "tool",
    "tools",
    "studio",
    "cloud",
    "labs",
    "works",
    "home",
    "blog",
    "docs",
    "mail",
    "chat",
    "code",
    "data",
    "site",
    "page",
    "free",
    "pro",
    "plus",
    "beta",
    "open",
    "next",
    "indie",
    "maker",
  ]);

  const toCompactTerm = (raw: string): string =>
    raw.toLowerCase().replace(/[^a-z0-9]/g, "");

  const extractDomainStem = (rawUrl?: string | null): string | null => {
    const host = normalizeHost(rawUrl);
    if (!host || CODE_HOST_RE.test(host) || INTERVIEW_HOST_RE.test(host)) {
      return null;
    }
    const stem = host.split(".")[0];
    if (!stem || stem.length < 4 || GENERIC_TERMS.has(stem)) return null;
    return stem;
  };

  const registerProductTerm = (raw?: string | null) => {
    if (!raw) return;
    const clean = raw
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "");
    if (!clean) return;
    if (clean.includes(".")) {
      const hostOnly = clean.split("/")[0];
      if (
        hostOnly &&
        !CODE_HOST_RE.test(hostOnly) &&
        !INTERVIEW_HOST_RE.test(hostOnly)
      ) {
        existingProductTerms.add(hostOnly);
        const stem = hostOnly.split(".")[0];
        if (stem && stem.length >= 4 && !GENERIC_TERMS.has(stem)) {
          existingProductTerms.add(stem);
          const compactStem = toCompactTerm(stem);
          if (compactStem.length >= 5 && !GENERIC_TERMS.has(compactStem)) {
            existingCompactTerms.add(compactStem);
          }
        }
      }
      return;
    }
    const normalized = clean.replace(/[^a-z0-9\s-]/g, " ").replace(/\s+/g, " ").trim();
    if (normalized.length >= 4 && !GENERIC_TERMS.has(normalized)) {
      existingProductTerms.add(normalized);
      const compact = toCompactTerm(normalized);
      if (compact.length >= 5 && !GENERIC_TERMS.has(compact)) {
        existingProductTerms.add(compact);
        existingCompactTerms.add(compact);
      }
    }
  };

  for (const m of CURATED_MAKERS) {
    const k = normalizeProductKey(m.website);
    if (k) {
      existingProductKeys.add(k);
      registerProductTerm(k);
    }
    if (m.story?.slug) existingSlugs.add(m.story.slug);
    for (const p of m.products) {
      const pk = normalizeProductKey(p.url);
      if (pk) {
        existingProductKeys.add(pk);
        registerProductTerm(pk);
      }
      registerProductTerm(p.name);
    }
  }

  const { data: existingDb } = await admin
    .from("curated_stories")
    .select("slug, website, products")
    .limit(500);

  for (const row of existingDb ?? []) {
    if (row.slug) existingSlugs.add(row.slug);
    const k = normalizeProductKey(row.website);
    if (k) {
      existingProductKeys.add(k);
      registerProductTerm(k);
    }
    if (Array.isArray(row.products)) {
      for (const p of row.products as { name?: string; url?: string }[]) {
        const pk = normalizeProductKey(p?.url);
        if (pk) {
          existingProductKeys.add(pk);
          registerProductTerm(pk);
        }
        registerProductTerm(p?.name);
      }
    }
  }

  const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const termRegexes = Array.from(existingProductTerms).map(
    (term) => new RegExp(`(?:^|[^a-z0-9])${escapeRegex(term)}(?:$|[^a-z0-9])`, "i")
  );
  const mentionsExistingProduct = (text: string) => {
    if (termRegexes.some((re) => re.test(text))) return true;
    const compactText = toCompactTerm(text);
    for (const ct of existingCompactTerms) {
      if (ct.length >= 7 && compactText.includes(ct)) {
        return true;
      }
    }
    return false;
  };

  // 2. Fetch candidates (Tavily proven-MRR cases prioritized, then Show HN & Reddit)
  const [tavilyList, hnList, redditList] = await Promise.all([
    fetchTavilyRevenueCandidates(),
    fetchHnCandidates(),
    fetchRedditCandidates(),
  ]);

  const rawCandidates = [...tavilyList, ...hnList, ...redditList]
    .filter((c) => {
      const productKey = normalizeProductKey(c.productUrl);
      if (!productKey) return false;
      if (existingProductKeys.has(productKey)) return false;
      const candStem = extractDomainStem(c.productUrl);
      if (candStem && existingCompactTerms.has(toCompactTerm(candStem))) {
        return false;
      }
      const host = normalizeHost(c.productUrl) || "";
      if (
        INTERVIEW_HOST_RE.test(host) &&
        mentionsExistingProduct(`${c.title} ${c.productUrl} ${c.rawText.slice(0, 600)}`)
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 20);

  if (rawCandidates.length === 0) {
    if (shouldNotify) {
      await sendDailyCurateAlertEmail({
        adminEmails,
        reason: "No fresh uncollected candidates returned from Show HN / Reddit.",
      }).catch(() => {});
    }
    return NextResponse.json({
      ok: true,
      skipped: true,
      adminEmailed: false,
      reason: "No fresh uncollected candidates found right now.",
    });
  }

  // 3. Probe top candidates' live websites to boost truly commercialized SaaS products
  const enriched = await Promise.all(
    rawCandidates.slice(0, 12).map(async (c) => {
      const site = await fetchWebsiteAnalysis(c.productUrl);
      const boostedScore = c.score + site.signalCount * 65;
      return { candidate: c, site, boostedScore };
    })
  );
  enriched.sort((a, b) => b.boostedScore - a.boostedScore);

  // 4. Evaluate top candidates with DeepSeek; require commercialRelevanceScore >= 7 (8 for Tavily)
  const validCategories: StoryCategory[] = [
    "solo_millionaire",
    "ai_pivot",
    "ship_fast",
    "seo_growth",
    "micro_saas_exit",
  ];
  const rejectedLog: string[] = [];

  for (const entry of enriched.slice(0, 8)) {
    const { candidate, site } = entry;
    const candidateHost = normalizeHost(candidate.productUrl) || "";
    const isCodeRepo = CODE_HOST_RE.test(candidateHost);
    const hnExtra = candidate.sourceId.startsWith("hn-")
      ? await fetchHnItemDetails(candidate.sourceId.replace(/^hn-/, ""))
      : "";

    try {
      const ai = await curateWithDeepSeek({
        candidate,
        websiteExcerpt: site.excerpt,
        monetizationSignals: site.signalsSummary,
        hnExtra,
      });

      if (!ai) {
        rejectedLog.push(`${candidate.title}: DeepSeek unavailable`);
        continue;
      }

      const relScore = Number(ai.commercialRelevanceScore ?? 0);
      const isTavilySource = candidate.sourceName.startsWith("Tavily");
      const passedGate = isTavilySource
        ? relScore >= 8
        : relScore >= 7 && !isCodeRepo;
      if (!passedGate) {
        rejectedLog.push(
          `${candidate.title} (${candidate.productUrl}): score ${relScore}/10 (signals: ${site.signalsSummary || "none"})`
        );
        continue;
      }

      const headlineEn = String(ai.headlineEn || "").trim();
      const headlineZh = String(ai.headlineZh || "").trim();
      const summaryEn = String(ai.summaryEn || "").trim();
      const summaryZh = String(ai.summaryZh || "").trim();
      const howFirstDollarEn = String(ai.howFirstDollarEn || "").trim();
      const howFirstDollarZh = String(ai.howFirstDollarZh || "").trim();
      const rawPromoXhs = String(ai.promoXhs || "").trim();
      const rawPromoJike = String(ai.promoJike || "").trim();
      const rawPromoX = String(ai.promoX || "").trim();
      const growthPlaybook = Array.isArray(ai.growthPlaybook)
        ? ai.growthPlaybook
        : [];
      const beginnerTakeaways = Array.isArray(ai.beginnerTakeaways)
        ? ai.beginnerTakeaways
        : [];

      const bilingualComplete =
        headlineEn.length >= 12 &&
        summaryEn.length >= 30 &&
        howFirstDollarEn.length >= 30 &&
        rawPromoX.length >= 20 &&
        CJK_RE.test(headlineZh) &&
        CJK_RE.test(summaryZh) &&
        CJK_RE.test(howFirstDollarZh) &&
        CJK_RE.test(rawPromoXhs) &&
        CJK_RE.test(rawPromoJike) &&
        growthPlaybook.length >= 2 &&
        beginnerTakeaways.length >= 2;

      if (!bilingualComplete) {
        rejectedLog.push(
          `${candidate.title}: incomplete bilingual fields from DeepSeek`
        );
        continue;
      }

      const safeCategory = validCategories.includes(ai.category as StoryCategory)
        ? (ai.category as StoryCategory)
        : "ship_fast";

      let safeSlug =
        slugifyStorySlug(String(ai.slug || candidate.title)) ||
        `daily-${Date.now()}`;
      if (existingSlugs.has(safeSlug)) {
        safeSlug = `${safeSlug}-${Date.now().toString().slice(-4)}`;
      }

      const pickRealProductUrl = (aiUrl: unknown, fallbackUrl: string) => {
        const fallbackClean = cleanProductUrl(fallbackUrl);
        if (typeof aiUrl === "string" && /^https?:\/\//i.test(aiUrl.trim())) {
          const aiClean = cleanProductUrl(aiUrl.trim());
          const aiHost = normalizeHost(aiClean) || "";
          if (aiHost && !INTERVIEW_HOST_RE.test(aiHost)) {
            return aiClean;
          }
        }
        return fallbackClean;
      };
      const firstAiProductUrl =
        Array.isArray(ai.products) && ai.products.length > 0
          ? (ai.products[0] as { url?: unknown })?.url
          : undefined;
      const cleanUrl = pickRealProductUrl(
        ai.website || firstAiProductUrl,
        candidate.productUrl
      );
      const cleanHost = normalizeHost(cleanUrl) || "";
      if (!cleanHost || INTERVIEW_HOST_RE.test(cleanHost) || BLOCKED_HOSTS.has(cleanHost)) {
        rejectedLog.push(
          `${candidate.title}: could not resolve real product homepage URL (got ${cleanUrl})`
        );
        continue;
      }
      const resolvedSite =
        cleanHost === candidateHost ? site : await fetchWebsiteAnalysis(cleanUrl);
      if (!resolvedSite.isLive || resolvedSite.isParked) {
        rejectedLog.push(
          `${candidate.title}: product URL ${cleanUrl} is ${resolvedSite.isParked ? "parked" : "unreachable"}`
        );
        continue;
      }
      const resolvedKey = normalizeProductKey(cleanUrl);
      const resolvedStem = extractDomainStem(cleanUrl);
      const resolvedCompactStem = resolvedStem ? toCompactTerm(resolvedStem) : "";
      const aiProductNames = Array.isArray(ai.products)
        ? (ai.products as { name?: unknown; url?: unknown }[])
            .map((p) => (typeof p?.name === "string" ? p.name.trim() : ""))
            .filter(Boolean)
        : [];
      const duplicateAiProduct = aiProductNames.find((name) => {
        const norm = name.toLowerCase().replace(/[^a-z0-9\s-]/g, " ").replace(/\s+/g, " ").trim();
        const compact = toCompactTerm(name);
        return (
          (norm.length >= 4 && !GENERIC_TERMS.has(norm) && existingProductTerms.has(norm)) ||
          (compact.length >= 5 && !GENERIC_TERMS.has(compact) && existingCompactTerms.has(compact))
        );
      });
      if (
        (resolvedKey && existingProductKeys.has(resolvedKey)) ||
        (resolvedCompactStem && existingCompactTerms.has(resolvedCompactStem)) ||
        duplicateAiProduct
      ) {
        rejectedLog.push(
          `${candidate.title}: product ${cleanUrl}${duplicateAiProduct ? ` (${duplicateAiProduct})` : ""} already curated`
        );
        continue;
      }
      const exactStoryLink = `https://indiehackers.cv/stories/${safeSlug}`;
      const totalMrr =
        typeof ai.totalMrr === "number" && ai.totalMrr >= 0
          ? Math.round(ai.totalMrr)
          : 0;
      const firstExitPrice =
        Array.isArray(ai.products) && ai.products.length > 0
          ? String((ai.products[0] as { exitPrice?: unknown })?.exitPrice || "")
          : "";
      const hasVerifiedExit =
        safeCategory === "micro_saas_exit" && /\$\s?\d/.test(firstExitPrice);

      // HARD profitability gate: never publish $0 Day-1 launches or unproven open-source toys
      if (totalMrr < 500 && !hasVerifiedExit) {
        rejectedLog.push(
          `${candidate.title} (${cleanUrl}): MRR $${totalMrr} < $500 hard gate — skipped unverified/new project`
        );
        continue;
      }
      const makerName = String(ai.makerName || candidate.author);
      const makerUsername =
        slugifyUsername(String(ai.makerUsername || makerName)) || "indiemaker";
      const ensureStoryLink = (rawText: string, fallbackPrefix: string) => {
        const text = rawText.trim() || fallbackPrefix;
        if (/indiehackers\.cv\b/i.test(text)) {
          return text.replace(
            /https?:\/\/indiehackers\.cv(?:\/[^\s)]*)?|indiehackers\.cv(?:\/[^\s)]*)?/gi,
            exactStoryLink
          );
        }
        return `${text}\n${exactStoryLink}`;
      };
      const promoXhs = ensureStoryLink(rawPromoXhs, headlineZh);
      const promoJike = ensureStoryLink(rawPromoJike, headlineZh);
      const promoX = ensureStoryLink(rawPromoX, headlineEn);

      const products = Array.isArray(ai.products)
        ? (ai.products as Record<string, unknown>[]).map((p) => ({
            ...p,
            url: pickRealProductUrl(p.url, cleanUrl),
          }))
        : [];
      const mainProductName =
        (products[0] as { name?: string } | undefined)?.name ||
        candidate.title.split(/[–—:-]/)[0]?.trim() ||
        makerName;

      const { error: insertErr } = await admin.from("curated_stories").upsert(
        {
          slug: safeSlug,
          maker_username: makerUsername,
          maker_name: makerName,
          maker_location: String(ai.makerLocation || "Remote"),
          x_handle: ai.xHandle ? String(ai.xHandle) : null,
          website: cleanUrl,
          total_mrr: totalMrr,
          category: safeCategory,
          read_time_minutes: Number(ai.readTimeMinutes || 5),
          headline_en: headlineEn,
          headline_zh: headlineZh,
          summary_en: summaryEn,
          summary_zh: summaryZh,
          how_first_dollar_en: howFirstDollarEn,
          how_first_dollar_zh: howFirstDollarZh,
          featured_quote_en: String(ai.featuredQuoteEn || ""),
          featured_quote_zh: String(ai.featuredQuoteZh || ""),
          growth_playbook: growthPlaybook,
          beginner_takeaways: beginnerTakeaways,
          key_metrics: Array.isArray(ai.keyMetrics) ? ai.keyMetrics : [],
          products,
          tech_stack: Array.isArray(ai.techStack)
            ? (ai.techStack as string[])
            : ["Next.js", "TypeScript"],
          promo_xhs: promoXhs,
          promo_jike: promoJike,
          promo_x: promoX,
          published: true,
        },
        { onConflict: "slug" }
      );

      if (insertErr) {
        if (shouldNotify) {
          await sendDailyCurateAlertEmail({
            adminEmails,
            reason: `Supabase upsert failed: ${insertErr.message}`,
          }).catch(() => {});
        }
        return NextResponse.json({ error: insertErr.message }, { status: 500 });
      }

      const monetizationSignal =
        String(ai.monetizationSummary || "") || site.signalsSummary || undefined;

      const emailRes = shouldNotify
        ? await sendDailyCurateReportEmail({
            adminEmails,
            slug: safeSlug,
            makerName,
            productName: mainProductName,
            headlineZh,
            summaryZh,
            sourceName: candidate.sourceName,
            sourceUrl: candidate.discussionUrl,
            mrr: totalMrr,
            qualityScore: relScore,
            monetizationSignal,
            promoXhs,
            promoJike,
            promoX,
          }).catch(() => ({ sent: false }))
        : { sent: false };

      // Toolkit curation now runs on its own dedicated Mon/Thu cron (/api/cron/toolkit-curate).
      // Only run inline here if ?toolkit=1 is explicitly requested.
      const forceToolkit = new URL(request.url).searchParams.get("toolkit") === "1";
      const toolkitResult = forceToolkit
        ? await runDailyToolkitCuration(1).catch((err) => ({
            ok: false,
            added: [],
            pruned: [],
            checkedCount: 0,
            totalCurated: 0,
            error: err instanceof Error ? err.message : "error",
          }))
        : { ok: true, added: [], pruned: [], checkedCount: 0, totalCurated: 0 };

      return NextResponse.json({
        ok: true,
        provider: "deepseek",
        qualityScore: relScore,
        monetizationSignal: monetizationSignal || null,
        source: candidate.sourceName,
        sourceUrl: candidate.discussionUrl,
        productUrl: cleanUrl,
        slug: safeSlug,
        storyUrl: `/stories/${safeSlug}`,
        headlineZh,
        headlineEn,
        rejectedCandidates: rejectedLog,
        adminEmailed: emailRes.sent,
        toolkitCuratedAdded: toolkitResult.added.length,
        toolkitPrunedCount: toolkitResult.pruned.length,
        toolkitCheckedCount: toolkitResult.checkedCount,
        ranAt: new Date().toISOString(),
      });
    } catch (err) {
      rejectedLog.push(
        `${candidate.title}: ${err instanceof Error ? err.message : "error"}`
      );
    }
  }

  // All top candidates failed quality gate -> alert only if ?notify=1
  if (shouldNotify) {
    await sendDailyCurateAlertEmail({
      adminEmails,
      reason:
        "今日候选均未通过商业化质量门禁（score < 6）或 DeepSeek 调用失败，已拦截未发布水文。",
      details: rejectedLog.join("\n"),
    }).catch(() => {});
  }

  // Toolkit curation runs on its own dedicated cron (/api/cron/toolkit-curate); only run inline on ?toolkit=1
  const forceToolkitFallback =
    new URL(request.url).searchParams.get("toolkit") === "1";
  const fallbackToolkit = forceToolkitFallback
    ? await runDailyToolkitCuration(1).catch((err) => ({
        ok: false,
        added: [],
        pruned: [],
        checkedCount: 0,
        totalCurated: 0,
        error: err instanceof Error ? err.message : "error",
      }))
    : { ok: true, added: [], pruned: [], checkedCount: 0, totalCurated: 0 };

  return NextResponse.json({
    ok: false,
    skipped: true,
    adminEmailed: false,
    toolkitCuratedAdded: fallbackToolkit.added.length,
    toolkitPrunedCount: fallbackToolkit.pruned.length,
    toolkitCheckedCount: fallbackToolkit.checkedCount,
    reason: "No candidate passed profitability & real-URL quality gate.",
    rejectedCandidates: rejectedLog,
  });
}

export async function GET(request: Request) {
  return runDailyCurate(request);
}

export async function POST(request: Request) {
  return runDailyCurate(request);
}
