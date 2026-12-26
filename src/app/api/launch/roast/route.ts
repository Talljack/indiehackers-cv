import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminEmail } from "@/lib/admin";
import { isSafePublicUrl, safeFetchPublicUrl } from "@/lib/auth-guard";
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

export type AuditPageType =
  | "saas_product"
  | "portfolio_blog"
  | "open_source_tool"
  | "mobile_app";

export interface LandingPageRoastReport {
  url: string;
  pageType?: AuditPageType;
  ogImage?: string | null;
  thinHtml?: boolean;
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
    hasNewsletter?: boolean;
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

/**
 * Preserves block/card line breaks so adjacent product metrics (e.g. "200+ EchoType Stars")
 * don't blur into neighboring items when fed to the LLM.
 */
function stripTagsStructured(html: string): string {
  return decodeHtmlEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, "\n")
      .replace(/<style[\s\S]*?<\/style>/gi, "\n")
      .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, "\n")
      .replace(/<(?:br|hr)\b[^>]*>/gi, "\n")
      .replace(
        /<\/?(?:p|div|section|article|header|footer|main|nav|aside|li|ul|ol|h[1-6]|tr|td|th|blockquote|figure|figcaption)\b[^>]*>/gi,
        "\n"
      )
      .replace(/<[^>]+>/g, " ")
      .replace(/[ \t]+/g, " ")
      .replace(/\n[ \t]+/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
  );
}

function resolveSafeOgImage(html: string, baseUrl: string): string | null {
  const raw =
    html.match(
      /<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]+content=["']([^"']+)["']/i
    )?.[1] ||
    html.match(
      /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:og:image|twitter:image)["']/i
    )?.[1];
  if (!raw) return null;
  try {
    const resolved = new URL(decodeHtmlEntities(raw.trim()), baseUrl);
    if (resolved.protocol !== "https:" && resolved.protocol !== "http:") {
      return null;
    }
    return isSafePublicUrl(resolved.toString()) ? resolved.toString() : null;
  } catch {
    return null;
  }
}

function extractPageSnapshot(html: string, baseUrl: string) {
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
  const structuredFull = stripTagsStructured(html).slice(0, 30000);
  // Send full structured copy when <= 5,800 chars; otherwise head + tail so footer forms/pricing/FAQ are never lost
  const bodyText =
    structuredFull.length <= 5800
      ? structuredFull
      : `${structuredFull.slice(0, 4200)}\n\n[...middle section omitted...]\n\n${structuredFull.slice(-1600)}`;
  const thinHtml = fullText.length < 250;
  const ogImage = resolveSafeOgImage(html, baseUrl);
  const fullLower = `${title} ${metaDesc} ${fullText}`.toLowerCase();

  // Strip newsletter / blog-subscribe phrasing so "订阅我的构建日志" doesn't trip paid-pricing detection
  const pricingScanText = fullLower.replace(
    /(?:订阅(?:我的|本站|博客|日志|构建日志|更新|周刊|邮件|通讯)|subscribe\s+to\s+(?:my|our|the)?\s*(?:newsletter|blog|updates?|digest))/gi,
    " "
  );

  // Count actual media elements rather than guessing from body words like "截图"
  const imgMatches = Array.from(html.matchAll(/<img\b[^>]*>/gi));
  const totalImgCount = imgMatches.length;
  const visualImgCount = imgMatches.filter((m) => {
    const tag = m[0].toLowerCase();
    if (/(?:favicon|logo|avatar|emoji|badge|icon)/.test(tag)) return false;
    const widthMatch = tag.match(/\bwidth=["']?(\d+)/);
    if (widthMatch && Number(widthMatch[1]) < 48) return false;
    return true;
  }).length;
  const videoCount =
    (html.match(/<video\b/gi)?.length || 0) +
    (html.match(/loom\.com|youtube\.com\/embed|vimeo\.com/gi)?.length || 0);
  const hasRichMediaUrl = /\.(?:gif|mp4|webm)\b/i.test(html);

  const detectedSignals = {
    hasPricing:
      /(\$\d+|€\d+|¥\d+|\/mo\b|\/month\b|\/year\b|lifetime\s+(?:deal|access|plan)|pricing\b|free\s+trial|定价|买断|免费版|付费版|月付|年付|订阅制|pro\s+plan|starter\s+plan)/i.test(
        pricingScanText
      ),
    hasDemoVisual: videoCount > 0 || hasRichMediaUrl || visualImgCount >= 1,
    hasFaq: /(faq|frequently asked|common questions|常见问题|q&a)/i.test(fullLower),
    hasRefundPolicy:
      /(refund|money[- ]back|guarantee|cancel anytime|no credit card|无理由退款|退款保障|随时取消|7[- ]day|14[- ]day|30[- ]day)/i.test(
        fullLower
      ),
    hasSocialProof:
      /(testimonial|review|trusted by|used by|loved by|subscribers|customers|teams|makers|users|stars|★|用户评价|好评|客户)/i.test(
        fullLower
      ),
    hasNewsletter:
      /<input[^>]+type=["']email["']/i.test(html) ||
      /(newsletter|subscribe\s+to\s+(?:my|our|the)?\s*(?:newsletter|blog|updates?)|订阅(?:我的|本站|博客|日志|构建日志|更新|周刊|邮件)|rss\s*订阅)/i.test(
        fullLower
      ),
  };

  // Detect page archetype so personal portfolios, OSS tools, and native apps get relevant audits
  const headerLower = `${title} ${metaDesc} ${h1List.join(" ")} ${h2List.join(" ")}`.toLowerCase();
  const ctaLower = ctaTexts.join(" ").toLowerCase();
  const topCopyLower = `${headerLower} ${fullLower.slice(0, 800)}`;
  const hasPricingNav =
    /<a\b[^>]*href=["'][^"']*\/pricing[^"']*["']/i.test(html) ||
    ctaTexts.some((t) => /^pricing$|^定价$|^价格$/i.test(t.trim()));

  const isWritingOrNoteApp =
    /(writing\s+app|markdown\s+editor|note[- ]taking\s+app|notes\s+app|for\s+mac,\s+iphone|macos,\s+ios)/i.test(
      topCopyLower
    );

  const hasPortfolioSignals =
    !isWritingOrNoteApp &&
    !hasPricingNav &&
    (
      /(independent builder|indie developer|indie hacker|personal site|portfolio|构建笔记|个人博客|作品集|个人主页|我是\s+[a-z0-9\u4e00-\u9fff]|正在交付的产品|recent posts|latest posts|essays|my writing|hi,\s*i['’]?m\s+|hello,\s*i['’]?m\s+|hey,\s*i\s+am\s+|hey,\s*i['’]?m\s+|open\s+sourceror|网络日志|技术博客)/i.test(
        topCopyLower
      ) ||
      (/(blog|博客|文章|笔记|posts|essays|talks)/i.test(`${headerLower} ${ctaLower}`) &&
        /(about|关于|projects|项目|talks|sponsors|github|twitter|x\.com)/i.test(fullLower) &&
        !/(component\s+library|build\s+tool|web\s+framework|javascript\s+runtime|orm\b|database|postgres)/i.test(
          topCopyLower
        ))
    );

  const hasHeroAppStoreOrDesktopCta =
    /(download\s+for\s+(?:mac|macos|windows|ios|iphone|ipad|linux)|download\s+(?:arc|zed|obsidian|bear|raycast|cleanshot)|get\s+cleanshot|buy\s+cleanshot|meet\s+arc|the\s+browser\s+company|for\s+mac(?:os)?\b|mac,\s+iphone|iphone,\s+ipad|apple\s+watch|mac\s+app\s+store|\.dmg\b|apple\s+silicon|native\s+(?:mac|macos|ios)\s+app|screen\s+capturing\s+app|writing\s+app|code\s+editor)/i.test(
      `${headerLower} ${ctaLower} ${fullLower.slice(0, 1200)}`
    );

  const hasAppStoreLinkInTop =
    /(apps\.apple\.com|play\.google\.com|testflight\.apple\.com)/i.test(html) &&
    !hasPricingNav &&
    !/(scheduling|calendar\s+infrastructure|payment\s+infrastructure|merchant\s+of\s+record|stripe|billing)/i.test(
      topCopyLower
    );

  const hasNativeAppSignals =
    !hasPortfolioSignals && (hasHeroAppStoreOrDesktopCta || hasAppStoreLinkInTop);

  const hasPureOssFrameworkHeader =
    /(component\s+library|ui\s+components|build\s+tool|javascript\s+runtime|web\s+framework|all-in-one\s+web\s+framework|css\s+framework|re-usable\s+components|copy\s+and\s+paste|foundation\s+for\s+your\s+design\s+system|typescript\s+orm|headless\s+typescript\s+orm|mit\s+license)/i.test(
      topCopyLower
    );

  const hasOssSignals =
    !hasPortfolioSignals &&
    !hasNativeAppSignals &&
    (
      hasPureOssFrameworkHeader ||
      (!hasPricingNav &&
        (/(open[- ]source|开源)/i.test(topCopyLower) ||
          (!detectedSignals.hasPricing &&
            /(npm install|npx\s+|pnpm\s+add|brew install|pip install|cargo install|curl\s+-fsSL|github\.com\/)/i.test(
              fullLower
            ))))
    );

  const detectedPageType: AuditPageType = hasPortfolioSignals
    ? "portfolio_blog"
    : hasNativeAppSignals
      ? "mobile_app"
      : hasOssSignals
        ? "open_source_tool"
        : "saas_product";

  return {
    title,
    metaDesc,
    h1List,
    h2List,
    ctaTexts,
    bodyText,
    detectedSignals,
    detectedPageType,
    thinHtml,
    ogImage,
    mediaStats: {
      totalImgCount,
      visualImgCount,
      videoCount,
    },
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
  if (
    snap.detectedPageType === "saas_product" &&
    (!sig.hasRefundPolicy || !sig.hasFaq)
  ) {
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
    pageType: snap.detectedPageType,
    ogImage: snap.ogImage,
    thinHtml: snap.thinHtml,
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
    const { response: res, finalUrl: resolvedUrl } = await safeFetchPublicUrl(
      safeUrl.toString(),
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          Accept:
            "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": isZh ? "zh-CN,zh;q=0.9,en;q=0.8" : "en-US,en;q=0.9",
        },
        signal: AbortSignal.timeout(9500),
      },
      3
    );
    finalUrl = resolvedUrl;
    if (!res.ok) {
      const isWaf = res.status === 403 || res.status === 429;
      return NextResponse.json(
        {
          error: isZh
            ? isWaf
              ? `该网站开启了防爬虫/WAF 保护（HTTP ${res.status}），暂不支持自动抓取。`
              : `目标网页返回 HTTP ${res.status}，请确认网址可公开访问。`
            : isWaf
              ? `Target site has bot/WAF protection enabled (HTTP ${res.status}) and blocks automated audits.`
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

  const snap = extractPageSnapshot(html, finalUrl);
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

  const pageTypeGuidance = (() => {
    switch (snap.detectedPageType) {
      case "portfolio_blog":
        return isZh
          ? "【页面类型适配：个人主页 / 独立开发者作品集与博客】这不是单一付费 SaaS 收银台！严禁吐槽“首页不是产品落地页/找不到可购买的商品”，严禁强迫加“退款保障”“SaaS 定价表”，也严禁建议“把其他产品全折叠/隐藏/删掉”。个人主页应该保留作品矩阵，但给 1–2 个旗舰产品加 Featured 视觉高亮与截图。请重点诊断：① 5 秒个人定位是否具体有记忆点；② 作品矩阵中旗舰代表作是否一眼可见；③ 首页是否缺少真实产品截图/视觉预览；④ 博客/作品到邮件订阅（若下方已检测到邮件订阅，切勿说“没有订阅入口”，改为评价其位置太靠页尾或钩子不够强）、X 或旗舰产品的导流路径。pricingAdvice 字段请输出「变现与导流建议」。"
          : "[PAGE ARCHETYPE: Personal Portfolio / Indie Builder Hub & Blog] This is NOT a single-product SaaS checkout page! NEVER complain that 'this is a personal bio instead of a product landing page' or 'nothing to buy'. NEVER tell the founder to add a SaaS refund policy, checkout FAQ, or hide/collapse/delete their other projects. Recommend keeping the portfolio visible while spotlighting 1-2 flagship products with Featured cards & real screenshots. If newsletter/email subscription is already detected below, NEVER claim it is missing—critique its placement or hook instead. Use pricingAdvice for Monetization & Funnel Strategy.";
      case "open_source_tool":
        return isZh
          ? "【页面类型适配：开源 / 免费开发者工具】严禁强行要求加“7 天退款保障”或复杂 SaaS 定价表。请重点诊断：5 秒能不能看懂解决什么工程痛点、是否有一行安装命令或实时演示、信任背书（Stars/对比数据/真实输出）以及赞助/Pro 托管版转化入口。pricingAdvice 字段请输出「商业化与开源变现建议」。"
          : "[PAGE ARCHETYPE: Open-Source / Free Developer Tool] Do NOT force SaaS refund guarantees. Focus on 5-second developer clarity, 1-line install / live demo proof, credibility signals, and optional Pro/cloud monetization path in pricingAdvice.";
      case "mobile_app":
        return isZh
          ? "【页面类型适配：移动/桌面原生 App 官网】请重点诊断：首屏是否用真实设备截图/短视频一眼展示核心体验、App Store/下载按钮是否显眼、免费/内购/买断说明是否透明，以及用户评分/评价背书。"
          : "[PAGE ARCHETYPE: Native Mobile/Desktop App Page] Focus on above-the-fold device screenshots/video, prominent App Store / download CTA, transparent free/IAP/one-time pricing, and ratings/reviews proof.";
      default:
        return isZh
          ? "【页面类型适配：SaaS / 独立付费产品落地页】专注 $0→$1,000 MRR 转化漏斗：首屏价值主张、产品视觉演示、社会认同、定价清晰度与首单信任保障。"
          : "[PAGE ARCHETYPE: Commercial SaaS / Indie Product Landing Page] Focus on $0->$1,000 MRR conversion: hero value prop, visual proof, social proof, pricing clarity, and checkout trust.";
    }
  })();

  const langRule = isZh
    ? [
        "【硬性输出规范】",
        "1. 语言统一：即使目标网页是英文，返回 JSON 中所有文本字段（含 heroRewrites 的 angle、headline 与 subheadline）都必须使用统一、自然、地道的中文撰写（不要出现“英文主标题 + 中文副标题”或“Pain-First / 痛点直击”这种双语斜杠混排；SaaS/MRR/CTA/Hero/FAQ/App Store 等常见词可保留英文）。",
        "2. 严控字数与防啰嗦：verdict 必须严格是 1 句犀利判断（绝对 <= 42 个中文字，严禁写 1) 2) 3) 分点或长段落！）；fiveSecondSummary <= 70 字；严禁出现“总体来看”“综上所述”“值得注意的是”等 AI 套话。",
        "3. 事实严谨（红线）：严格核对正文每行归属，绝不把 A 产品的数据张冠李戴到 B 产品上（例如原文写着 EchoType 有 200+ Stars，绝对不能写到 KeyBox 头上！）；严格尊重已检测信号（某项已存在时绝不误报“没有/缺失”，改为评价其位置太深或力度不够）；当页面视觉图片和视频均为 0 时，用自然中文指出“首页 0 张产品截图”，禁止在输出中出现任何英文程序变量名。",
      ].join("\n")
    : [
        "STRICT CONTRACT:",
        "1. ALL text fields MUST be sharp, direct, zero-fluff English (zero Chinese characters, no bilingual slashes like 'Pain-First / 痛点直击').",
        "2. Hard length budget: verdict MUST be strictly 1 punchy sentence (<= 22 words, NO numbered lists like 1) 2) 3)); fiveSecondSummary <= 32 words; ban robotic openers ('Overall', 'In conclusion', 'Great job').",
        "3. Strict Fact Grounding: Verify which product owns each metric before citing it—NEVER misattribute Product A's stars/users to Product B. Respect Detected Signals (when true, NEVER claim that element is missing; critique its placement or strength instead). When visualImgCount=0 and videoCount=0, state clearly in plain English that the page has zero product screenshots/visuals (never print raw field names like visualImgCount).",
      ].join("\n");

  const angleExamples = isZh
    ? { a1: "痛点直击", a2: "结果量化", a3: "精准人群" }
    : { a1: "Pain-First", a2: "Outcome-Driven", a3: "Niche ICP" };

  const prompt = `You are a direct, high-converting indie product & landing page strategist.
Audit this live webpage and tell the founder EXACTLY why cold visitors bounce without taking action, and EXACTLY what copy/structure to change today.

URL: ${finalUrl}
Detected Page Type: ${snap.detectedPageType}
Title: ${snap.title || "(missing)"}
Meta Description: ${snap.metaDesc || "(missing)"}
H1: ${snap.h1List.join(" | ") || "(none)"}
H2s: ${snap.h2List.join(" | ") || "(none)"}
Button/CTA Texts: ${snap.ctaTexts.join(" | ") || "(none)"}
Detected Signals: pricing=${snap.detectedSignals.hasPricing}, visualDemo=${snap.detectedSignals.hasDemoVisual}, socialProof=${snap.detectedSignals.hasSocialProof}, newsletter=${snap.detectedSignals.hasNewsletter}, faq=${snap.detectedSignals.hasFaq}, refundPolicy=${snap.detectedSignals.hasRefundPolicy}
Page Media: ${snap.mediaStats.visualImgCount} product images (${snap.mediaStats.totalImgCount} total img tags), ${snap.mediaStats.videoCount} videos
Thin HTML / Likely CSR SPA: ${snap.thinHtml}
Has OG Image: ${Boolean(snap.ogImage)}
Visible Page Copy (structured by block):
${snap.bodyText}

${pageTypeGuidance}

${langRule}

Return ONLY valid JSON with these exact keys (no markdown fences):
{
  "pageType": "saas_product" | "portfolio_blog" | "open_source_tool" | "mobile_app",
  "clarityScore": 0-100 integer calibrated across the full scale (avoid clustering at 62/68/72! Use exact integers like 43, 57, 64, 79, 86: 25-49 = unclear/thin/zero CTA or visuals; 50-67 = understandable but major conversion leaks; 68-81 = solid page with clear positioning + visuals/proof; 82-93 = benchmark-grade high-converting page like Stripe/Linear/CleanShot),
  "fiveSecondSummary": "Concise 1-sentence summary of what a cold stranger thinks this page offers in 5s (<=70 zh chars or <=32 en words)",
  "verdict": "STRICTLY 1 punchy sentence diagnosing the #1 conversion leak (<=42 zh chars or <=22 en words, NO numbered lists)",
  "heroRewrites": [
    { "angle": "${angleExamples.a1}", "headline": "Punchy H1 rewrite", "subheadline": "Concrete 1-sentence H2 rewrite" },
    { "angle": "${angleExamples.a2}", "headline": "Punchy H1 rewrite", "subheadline": "Concrete 1-sentence H2 rewrite" },
    { "angle": "${angleExamples.a3}", "headline": "Punchy H1 rewrite", "subheadline": "Concrete 1-sentence H2 rewrite" }
  ],
  "trustGaps": [
    { "severity": "high" or "medium", "issue": "Specific weak copy or missing element on THIS page", "fix": "Exact actionable fix" }
  ],
  "pricingAdvice": "Concrete monetization / pricing / funnel recommendation tailored to THIS pageType and product",
  "quickWins": ["30-min fix #1", "30-min fix #2", "30-min fix #3"]
}`;

  const systemPrompt = (() => {
    if (snap.detectedPageType === "portfolio_blog") {
      return isZh
        ? "你是一位直率、一针见血的独立开发者个人品牌与作品集转化顾问。你深知个人主页/博客的目标是建立信任、突出代表作与沉淀订阅/导流，而不是做成单一 SaaS 收银台。无论目标网页是什么语言，都必须严格用中文输出 JSON 报告的所有文本字段。"
        : "You are a direct, sharp indie-builder portfolio & personal-brand strategist. You know a personal hub/blog optimizes for positioning, flagship project spotlight, and reader funnel—not a SaaS checkout page. Always return valid JSON.";
    }
    if (snap.detectedPageType === "open_source_tool") {
      return isZh
        ? "你是一位直率、一针见血的开源开发者工具与 DevRel 增长顾问。你关注 5 秒技术价值理解、一键安装/演示体验、社区信任背书与可持续商业化。无论目标网页是什么语言，都必须严格用中文输出 JSON 报告的所有文本字段。"
        : "You are a direct, sharp open-source developer-tool & DevRel growth strategist. Focus on 5-second developer clarity, instant install/demo friction, trust signals, and sustainable OSS monetization. Always return valid JSON.";
    }
    if (snap.detectedPageType === "mobile_app") {
      return isZh
        ? "你是一位直率、一针见血的原生移动/桌面 App 官网转化顾问。你关注真实设备截图演示、下载按钮可见度、免费/买断/内购透明度与用户评分背书。无论目标网页是什么语言，都必须严格用中文输出 JSON 报告的所有文本字段。"
        : "You are a direct, sharp native mobile & desktop app conversion strategist. Focus on visual product screenshots, prominent download CTA, transparent free/IAP/one-time pricing, and review proof. Always return valid JSON.";
    }
    return isZh
      ? "你是一位直率、一针见血的独立开发 SaaS 转化率专家（专注 $0→$1,000 MRR 冷启动）。无论目标落地页是什么语言，都必须严格用中文输出 JSON 报告的所有文本字段，禁止输出纯英文分析。"
      : "You are a direct, high-converting SaaS conversion strategist. Always return valid JSON matching the exact schema requested.";
  })();

  try {
    const llmRes = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.DEEPSEEK_MODEL || "deepseek-chat",
        temperature: 0.35,
        max_tokens: 1200,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: systemPrompt,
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

    const validPageTypes: AuditPageType[] = [
      "saas_product",
      "portfolio_blog",
      "open_source_tool",
      "mobile_app",
    ];
    const resolvedPageType: AuditPageType =
      typeof parsedReport.pageType === "string" &&
      validPageTypes.includes(parsedReport.pageType as AuditPageType)
        ? (parsedReport.pageType as AuditPageType)
        : snap.detectedPageType;

    const rawVerdict =
      typeof parsedReport.verdict === "string" && parsedReport.verdict.trim()
        ? parsedReport.verdict.trim()
        : fallback.verdict;
    const verdict =
      isZh && rawVerdict.length > 56
        ? `${rawVerdict.slice(0, 54).replace(/[，、；：,\s]+$/, "")}。`
        : rawVerdict;

    const report: LandingPageRoastReport = {
      url: finalUrl,
      pageType: resolvedPageType,
      ogImage: snap.ogImage,
      thinHtml: snap.thinHtml,
      clarityScore:
        typeof parsedReport.clarityScore === "number"
          ? Math.max(10, Math.min(99, Math.round(parsedReport.clarityScore)))
          : fallback.clarityScore,
      fiveSecondSummary:
        typeof parsedReport.fiveSecondSummary === "string" &&
        parsedReport.fiveSecondSummary.trim()
          ? parsedReport.fiveSecondSummary.trim()
          : fallback.fiveSecondSummary,
      verdict,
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
