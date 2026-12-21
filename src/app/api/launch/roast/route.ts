import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminEmail } from "@/lib/admin";
import { isSafePublicUrl } from "@/lib/auth-guard";
import { getViewerPlan } from "@/lib/stories";
import { createServerSupabase } from "@/lib/supabase/server";

export const maxDuration = 45;

const GUEST_ROAST_DAILY = 1;
const FREE_ROAST_DAILY = 2;
const dailyRoastUsage = new Map<string, number>();

function getClientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) {
    const first = fwd.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

const RoastRequestSchema = z.object({
  url: z.string().trim().min(4).max(300),
  locale: z.enum(["zh", "en"]).optional(),
});

export interface LandingPageRoastReport {
  url: string;
  clarityScore: number;
  fiveSecondSummary: string;
  verdict: string;
  heroRewrites: {
    angle: string;
    headline: string;
    subheadline: string;
  }[];
  trustGaps: {
    severity: "high" | "medium";
    issue: string;
    fix: string;
  }[];
  pricingAdvice: string;
  quickWins: string[];
  detectedSignals: {
    hasPricing: boolean;
    hasDemoVisual: boolean;
    hasFaq: boolean;
    hasRefundPolicy: boolean;
    hasSocialProof: boolean;
  };
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ");
}

function stripTags(html: string): string {
  return decodeHtmlEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
  );
}

function extractPageSnapshot(html: string) {
  const title = decodeHtmlEntities(
    html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() || ""
  ).slice(0, 140);

  const metaDesc = decodeHtmlEntities(
    html.match(
      /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i
    )?.[1] ||
      html.match(
        /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i
      )?.[1] ||
      html.match(
        /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i
      )?.[1] ||
      ""
  ).slice(0, 220);

  const h1List = Array.from(html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi))
    .map((m) => stripTags(m[1]).slice(0, 140))
    .filter(Boolean)
    .slice(0, 3);

  const h2List = Array.from(html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi))
    .map((m) => stripTags(m[1]).slice(0, 120))
    .filter(Boolean)
    .slice(0, 6);

  const ctaTexts = Array.from(
    html.matchAll(/<(?:button|a)[^>]*>([\s\S]*?)<\/(?:button|a)>/gi)
  )
    .map((m) => stripTags(m[1]).slice(0, 48))
    .filter((t) => t.length >= 2 && t.length <= 40)
    .slice(0, 14);

  const fullText = stripTags(html).slice(0, 30000);
  const bodyText = fullText.slice(0, 3200);
  const fullLower = `${title} ${metaDesc} ${fullText}`.toLowerCase();

  const detectedSignals = {
    hasPricing:
      /(\$\d+|€\d+|¥\d+|\/mo|\/month|\/year|lifetime|pricing|plans|free trial|定价|买断|订阅|免费版)/i.test(
        fullLower
      ),
    hasDemoVisual:
      /<video\b/i.test(html) ||
      /\.gif\b|loom\.com|youtube\.com\/embed|vimeo\.com/i.test(html) ||
      /(screenshot|live demo|demo|preview|product tour|演示|截图)/i.test(fullLower),
    hasFaq: /(faq|frequently asked|common questions|常见问题|q&a)/i.test(fullLower),
    hasRefundPolicy:
      /(refund|money[- ]back|guarantee|cancel anytime|no credit card|无理由退款|退款保障|随时取消|7[- ]day|14[- ]day|30[- ]day)/i.test(
        fullLower
      ),
    hasSocialProof:
      /(testimonial|review|trusted by|used by|loved by|subscribers|customers|teams|makers|users|stars|★|用户评价|好评|客户)/i.test(
        fullLower
      ),
  };

  return {
    title,
    metaDesc,
    h1List,
    h2List,
    ctaTexts,
    bodyText,
    detectedSignals,
  };
}

function buildFallbackReport(
  url: string,
  snap: ReturnType<typeof extractPageSnapshot>,
  isZh: boolean
): LandingPageRoastReport {
  const sig = snap.detectedSignals;
  let score = 52;
  if (snap.h1List.length > 0) score += 10;
  if (sig.hasPricing) score += 10;
  if (sig.hasDemoVisual) score += 10;
  if (sig.hasSocialProof) score += 8;
  if (sig.hasRefundPolicy) score += 5;
  if (sig.hasFaq) score += 5;

  const gaps: LandingPageRoastReport["trustGaps"] = [
    {
      severity: "medium",
      issue: isZh
        ? "首屏转化路径可以更直接，缺少零门槛行动引导。"
        : "Above-the-fold CTA could be sharper with clearer zero-friction microcopy.",
      fix: isZh
        ? "在主按钮下方补 1 行降低决策门槛的小字（如“无需信用卡 · 30 秒体验”）。"
        : "Add a short friction-reducing line under the primary CTA (e.g. No credit card required).",
    },
  ];
  if (!sig.hasDemoVisual) {
    gaps.push({
      severity: "high",
      issue: isZh
        ? "首屏缺少直观的产品演示（GIF / 短视频 / 真截图）"
        : "Missing above-the-fold visual proof (GIF, video, or real UI screenshot)",
      fix: isZh
        ? "在 Hero 标题正下方放一张 15 秒循环 GIF 或清晰核心界面截图，3 秒让人看懂怎么用。"
        : "Place a 15-second looping GIF or crisp product UI screenshot directly below the hero CTA.",
    });
  }
  if (!sig.hasPricing) {
    gaps.push({
      severity: "high",
      issue: isZh
        ? "落地页未明确露出价格区间或付费方案"
        : "No clear pricing anchor visible on the landing page",
      fix: isZh
        ? "在首页直接展示 2 档极简定价（免费体验 + Pro/早鸟买断），别让用户点 3 次才看到价格。"
        : "Add a clean 2-tier pricing block (Free + Pro / Early Bird Lifetime) right on the main page.",
    });
  }
  if (!sig.hasSocialProof) {
    gaps.push({
      severity: "medium",
      issue: isZh
        ? "缺少社会认同或真实使用背书"
        : "No social proof, testimonials, or concrete usage proof",
      fix: isZh
        ? "冷启动阶段先放 2–3 条真实内测用户反馈、创始人头像签名，或 GitHub Stars / App Store 评分。"
        : "Add 2–3 early beta quotes, founder note with avatar, or real GitHub/App Store proof.",
    });
  }
  if (!sig.hasRefundPolicy || !sig.hasFaq) {
    gaps.push({
      severity: "medium",
      issue: isZh
        ? "定价区缺少 FAQ 或退款保障，降低首单转化信任"
        : "Missing FAQ or refund guarantee near checkout",
      fix: isZh
        ? "在付款按钮下方补 1 行「7 天无理由退款」和 3 个高频答疑，打消首单顾虑。"
        : "Add a 7-day refund guarantee line under the CTA plus 3 concise FAQs.",
    });
  }

  return {
    url,
    clarityScore: Math.min(92, score),
    fiveSecondSummary:
      snap.h1List[0] ||
      snap.title ||
      (isZh ? "首屏主标题不够明确，陌生访客需要猜它是干嘛的。" : "Hero headline is unclear; visitors have to guess what it does."),
    verdict: isZh
      ? "能看出你在认真做产品，但首屏卖点和转化信任信号还不够锋利，陌生访客容易看完就关。"
      : "Solid product effort, but the above-the-fold value prop and trust signals are too soft to convert cold traffic.",
    heroRewrites: [
      {
        angle: isZh ? "痛点直击版" : "Pain-First",
        headline: isZh
          ? `告别低效试错，用 ${snap.title || "你的产品"} 5 分钟搞定核心工作流`
          : `Stop wasting hours — solve your core workflow in 5 minutes`,
        subheadline: isZh
          ? "专为独立开发者与小团队打造，开箱即用，免费体验再付费。"
          : snap.metaDesc ||
            "Built for solo makers and small teams. Zero setup, try free before upgrading.",
      },
      {
        angle: isZh ? "结果量化版" : "Outcome-Driven",
        headline: isZh
          ? `把原本 2 小时的工作压缩到 3 分钟`
          : `Turn a 2-hour weekly chore into a 3-minute habit`,
        subheadline: isZh
          ? "无需复杂配置，直接看到可交付结果。"
          : "No complex onboarding — get a tangible output on your very first visit.",
      },
      {
        angle: isZh ? "细分人群版" : "ICP-Specific",
        headline: isZh
          ? `写给独立开发者的极简工具：上线第一天就能用`
          : `The no-bloat tool built specifically for indie makers`,
        subheadline: isZh
          ? "一次性早鸟买断，无隐藏月费，支持随时导出数据。"
          : "Simple indie pricing, instant setup, and full ownership of your data.",
      },
    ],
    trustGaps: gaps,
    pricingAdvice: isZh
      ? "冷启动前 50 位付费用户最怕「新工具按月扣费怕跑路」：建议主推一个 $19–$39 限时早鸟买断档，同时保留低门槛免费体验，先跑通人生第一笔收款。"
      : "Cold-start buyers hesitate on recurring subscriptions from new tools. Lead with a $19–$39 Early Bird Lifetime deal alongside a narrow free tier to win your first 20 paying users fast.",
    quickWins: isZh
      ? [
          "把首屏 H1 改成「帮谁 + 解决什么痛点 + 得到什么结果」，控制在 15 字以内。",
          "在主按钮下方加一行降低心理门槛的小字（如：无需信用卡 · 30 秒体验）。",
          "定价卡下方补上「7 天不满意全额退款」与真实创始人联系方式。",
        ]
      : [
          "Rewrite H1 into [Who] + [Specific Outcome] under 10 words.",
          "Add friction-reducing microcopy under the primary CTA (e.g. No credit card required).",
          "Add a 7-day no-questions refund line and founder contact right below pricing.",
        ],
    detectedSignals: sig,
  };
}

export async function POST(request: Request) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const isCronAdminAuth = Boolean(
    cronSecret && request.headers.get("authorization") === `Bearer ${cronSecret}`
  );
  const supabase = isCronAdminAuth ? null : await createServerSupabase();
  const { data: auth } = (await supabase?.auth.getUser()) ?? { data: null };
  const today = new Date().toISOString().slice(0, 10);

  let isPro = isCronAdminAuth;
  let usageKey = "";
  let dailyLimit = GUEST_ROAST_DAILY;

  if (isCronAdminAuth) {
    usageKey = `admin-qa:${today}`;
  } else if (auth?.user) {
    const [viewerPlan, isAdmin] = await Promise.all([
      getViewerPlan(),
      Promise.resolve(isAdminEmail(auth.user.email)),
    ]);
    isPro = viewerPlan === "pro" || viewerPlan === "lifetime" || isAdmin;
    usageKey = `u:${auth.user.id}:${today}`;
    dailyLimit = FREE_ROAST_DAILY;
  } else {
    usageKey = `ip:${getClientIp(request)}:${today}`;
    dailyLimit = GUEST_ROAST_DAILY;
  }

  const used = dailyRoastUsage.get(usageKey) || 0;
  if (!isPro && used >= dailyLimit) {
    if (!auth?.user) {
      return NextResponse.json(
        {
          error:
            "今日免登录体检次数已用完（1/1），免费登录后每天可再测 2 次！",
          requiresAuth: true,
        },
        { status: 401 }
      );
    }
    return NextResponse.json(
      {
        error:
          "Free tier includes 2 landing page roasts per day. Upgrade to Pro ($29/yr or $39 Lifetime) for unlimited diagnostics.",
        requiresPro: true,
      },
      { status: 402 }
    );
  }

  const parsed = RoastRequestSchema.safeParse(
    await request.json().catch(() => null)
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please enter a valid public website URL." },
      { status: 400 }
    );
  }

  const isZh = parsed.data.locale !== "en";
  const raw = parsed.data.url.trim();
  const normalized = raw.startsWith("http") ? raw : `https://${raw}`;
  const safeUrl = isSafePublicUrl(normalized);
  if (!safeUrl) {
    return NextResponse.json(
      { error: "Please enter a valid public https:// website URL." },
      { status: 400 }
    );
  }

  let html = "";
  let finalUrl = safeUrl.toString();
  try {
    const res = await fetch(safeUrl.toString(), {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; indiehackers.cv-roaster/1.0; +https://indiehackers.cv)",
        Accept: "text/html,application/xhtml+xml",
      },
      signal: AbortSignal.timeout(8500),
    });
    if (!res.ok) {
      return NextResponse.json(
        {
          error: isZh
            ? `目标网页返回 HTTP ${res.status}，请确认网址可公开访问。`
            : `Target page returned HTTP ${res.status}. Make sure the URL is publicly accessible.`,
        },
        { status: 400 }
      );
    }
    finalUrl = res.url || finalUrl;
    html = (await res.text()).slice(0, 220_000);
  } catch {
    return NextResponse.json(
      {
        error: isZh
          ? "无法抓取该网址（超时或被防火墙拦截），请确认链接有效。"
          : "Could not fetch that URL (timeout or blocked by firewall).",
      },
      { status: 400 }
    );
  }

  if (!isPro) {
    dailyRoastUsage.set(usageKey, used + 1);
  }

  const snap = extractPageSnapshot(html);
  const apiKey = process.env.DEEPSEEK_API_KEY?.trim();
  const baseUrl = (
    process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com"
  ).replace(/\/$/, "");

  if (!apiKey) {
    return NextResponse.json({
      ok: true,
      provider: "heuristic",
      report: buildFallbackReport(finalUrl, snap, isZh),
    });
  }

  const langRule = isZh
    ? [
        "【硬性输出规范】",
        "1. 语言统一：即使目标网页是英文，返回 JSON 中所有文本字段（含 heroRewrites 的 headline 与 subheadline）都必须使用统一、自然、地道的中文撰写（不要出现“英文主标题 + 中文副标题”混排；SaaS/MRR/CTA/Hero/FAQ 可保留英文）。",
        "2. 严控字数与防啰嗦：verdict 必须严格是 1 句犀利判断（绝对 <= 42 个中文字，严禁写 1) 2) 3) 分点或长段落！）；fiveSecondSummary <= 70 字；严禁出现“总体来看”“综上所述”“值得注意的是”等 AI 套话。",
        "3. 事实严谨：严格尊重上方 Detected Signals（已扫描整页全文）：只要某项信号为 true，绝对不要误报“完全没有该板块/缺少 FAQ/完全没有社会证明”，应改为评价其位置是否太深或力度不够。",
      ].join("\n")
    : [
        "STRICT CONTRACT:",
        "1. ALL text fields MUST be sharp, direct, zero-fluff English (zero Chinese characters).",
        "2. Hard length budget: verdict MUST be strictly 1 punchy sentence (<= 22 words, NO numbered lists like 1) 2) 3)); fiveSecondSummary <= 32 words; ban robotic openers ('Overall', 'In conclusion', 'Great job').",
        "3. Respect Detected Signals (scanned across full page HTML) — NEVER claim a section is completely missing when its signal is true; critique its placement or strength instead.",
      ].join("\n");

  const prompt = `You are a direct, high-converting indie SaaS landing page strategist ($0 -> $1,000 MRR specialist).
Audit this live landing page and tell the solo founder EXACTLY why cold visitors leave without paying, and EXACTLY what copy/structure to change today.

URL: ${finalUrl}
Title: ${snap.title || "(missing)"}
Meta Description: ${snap.metaDesc || "(missing)"}
H1: ${snap.h1List.join(" | ") || "(none)"}
H2s: ${snap.h2List.join(" | ") || "(none)"}
Button/CTA Texts: ${snap.ctaTexts.join(" | ") || "(none)"}
Detected Signals: ${JSON.stringify(snap.detectedSignals)}
Visible Page Copy Excerpt:
${snap.bodyText}

${langRule}

Return ONLY valid JSON with these exact keys (no markdown fences):
{
  "clarityScore": 0-100 integer (strict: most indie pages score 45-78; only give 85+ if value prop, audience, visual proof, and pricing are crystal clear),
  "fiveSecondSummary": "Concise 1-sentence summary of what a cold stranger thinks this product does in 5s (<=70 zh chars or <=32 en words)",
  "verdict": "STRICTLY 1 punchy sentence diagnosing the #1 conversion leak (<=42 zh chars or <=22 en words, NO numbered lists)",
  "heroRewrites": [
    { "angle": "Pain-First / 痛点直击", "headline": "Punchy H1 rewrite", "subheadline": "Concrete 1-sentence H2 rewrite" },
    { "angle": "Outcome / 结果量化", "headline": "Punchy H1 rewrite", "subheadline": "Concrete 1-sentence H2 rewrite" },
    { "angle": "Niche ICP / 精准人群", "headline": "Punchy H1 rewrite", "subheadline": "Concrete 1-sentence H2 rewrite" }
  ],
  "trustGaps": [
    { "severity": "high" or "medium", "issue": "Specific weak copy or missing element on THIS page", "fix": "Exact actionable fix" }
  ],
  "pricingAdvice": "Concrete $0->$1k cold-start pricing recommendation tailored to this specific product",
  "quickWins": ["30-min fix #1", "30-min fix #2", "30-min fix #3"]
}`;

  try {
    const llmRes = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.DEEPSEEK_MODEL || "deepseek-chat",
        temperature: 0.3,
        max_tokens: 1200,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: isZh
              ? "你是一位直率、一针见血的独立开发 SaaS 转化率专家（专注 $0→$1,000 MRR 冷启动）。无论目标落地页是什么语言，都必须严格用中文输出 JSON 报告的所有文本字段，禁止输出纯英文分析。"
              : "You are a direct, high-converting SaaS conversion strategist. Always return valid JSON matching the exact schema requested.",
          },
          { role: "user", content: prompt },
        ],
      }),
      signal: AbortSignal.timeout(28000),
    });

    if (!llmRes.ok) {
      return NextResponse.json({
        ok: true,
        provider: "heuristic",
        report: buildFallbackReport(finalUrl, snap, isZh),
      });
    }

    const llmJson = (await llmRes.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = llmJson.choices?.[0]?.message?.content;
    if (!content) {
      return NextResponse.json({
        ok: true,
        provider: "heuristic",
        report: buildFallbackReport(finalUrl, snap, isZh),
      });
    }

    const parsedReport = JSON.parse(content) as Partial<LandingPageRoastReport>;
    const fallback = buildFallbackReport(finalUrl, snap, isZh);

    const report: LandingPageRoastReport = {
      url: finalUrl,
      clarityScore:
        typeof parsedReport.clarityScore === "number"
          ? Math.max(10, Math.min(99, Math.round(parsedReport.clarityScore)))
          : fallback.clarityScore,
      fiveSecondSummary:
        typeof parsedReport.fiveSecondSummary === "string" &&
        parsedReport.fiveSecondSummary.trim()
          ? parsedReport.fiveSecondSummary.trim()
          : fallback.fiveSecondSummary,
      verdict:
        typeof parsedReport.verdict === "string" && parsedReport.verdict.trim()
          ? parsedReport.verdict.trim()
          : fallback.verdict,
      heroRewrites:
        Array.isArray(parsedReport.heroRewrites) &&
        parsedReport.heroRewrites.length > 0
          ? parsedReport.heroRewrites.slice(0, 3)
          : fallback.heroRewrites,
      trustGaps:
        Array.isArray(parsedReport.trustGaps) &&
        parsedReport.trustGaps.length > 0
          ? parsedReport.trustGaps.slice(0, 5)
          : fallback.trustGaps,
      pricingAdvice:
        typeof parsedReport.pricingAdvice === "string" &&
        parsedReport.pricingAdvice.trim()
          ? parsedReport.pricingAdvice.trim()
          : fallback.pricingAdvice,
      quickWins:
        Array.isArray(parsedReport.quickWins) &&
        parsedReport.quickWins.length > 0
          ? parsedReport.quickWins.slice(0, 3)
          : fallback.quickWins,
      detectedSignals: snap.detectedSignals,
    };

    return NextResponse.json({
      ok: true,
      provider: "deepseek",
      report,
    });
  } catch {
    return NextResponse.json({
      ok: true,
      provider: "heuristic",
      report: buildFallbackReport(finalUrl, snap, isZh),
    });
  }
}
