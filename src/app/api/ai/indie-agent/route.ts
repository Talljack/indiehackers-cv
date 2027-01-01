import { createHash, randomUUID } from "crypto";
import { after, NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { CURATED_MAKERS } from "@/data/curated-makers";
import {
  AI_COST_RULES,
  CHANNEL_PLAYBOOK,
  IOS_INDIE_PLAYBOOK,
  PAYMENT_COMPARISON,
  RISK_OPS_PLAYBOOK,
  ROADMAP_STAGES,
  TOOLKIT_ITEMS,
} from "@/data/indie-toolkit";
import { ROADMAP_GUIDES } from "@/data/roadmap-guides-index";
import { isAdminEmail } from "@/lib/admin";
import { recordAgentInteraction } from "@/lib/agent-logs";
import { readPrivateJson, writePrivateJson } from "@/lib/app-store";
import { getServiceSupabase } from "@/lib/billing";
import { consumeRateLimit, getClientIp } from "@/lib/rate-limit";
import { createServerSupabase } from "@/lib/supabase/server";
import { getMergedStories, getViewerPlan } from "@/lib/stories";
import { getLiveCuratedToolkitItems } from "@/lib/toolkit-curator";
import { formatMrr } from "@/lib/utils";

const GUEST_DAILY_LIMIT = 2;
const FREE_DAILY_LIMIT = 10;
const PRO_DAILY_SOFT_LIMIT = 100;

const requestSchema = z.object({
  question: z.string().trim().min(2).max(400),
  locale: z.enum(["zh", "en"]).optional().default("zh"),
  webResearch: z.boolean().optional().default(false),
  stream: z.boolean().optional().default(false),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(1200),
      })
    )
    .max(6)
    .optional()
    .default([]),
});

interface RagDoc {
  id: string;
  kind:
    | "platform"
    | "story"
    | "maker"
    | "guide"
    | "toolkit"
    | "channel"
    | "payment"
    | "playbook"
    | "roadmap";
  title: string;
  badge: string;
  href: string;
  searchText: string;
  snippet: string;
}

export interface AgentReference {
  title: string;
  href: string;
  badge: string;
}

export interface WebResearchSource {
  title: string;
  url: string;
  source: string;
  snippet: string;
}

const dailyUsage = new Map<string, number>();

const DOMAIN_SIGNAL_RE =
  /\b(saas|ios|app|storekit|stripe|creem|paddle|indie|mcp|skill|nextjs|swiftui|react|supabase|vercel|seo|aso|mrr|arr|api|ai|llm|agent|webhook|paywall|pricing|mvp|reddit|hn|v2ex|github|posthog|sentry|cursor|claude|codex|landing|churn|ltv|cac|domain|rls)\b|独立开发|出海|收款|订阅|提审|变现|付费|定价|冷启动|获客|转化|留存|注册|用户|产品|项目|技术栈|工具箱|控本|拒付|合规|隐私|退款|推广|小红书|即刻|案例|教程|工作台|履历|卖掉|收购/i;

const OBVIOUS_CHITCHAT_RE =
  /^(?:你好|您好|嗨|哈喽|在吗|在不在|早安|晚安|早上好|晚上好|hello|hi|hey|yo|sup|how are you|who are you|what'?s up)[!！?？。.,，\s]*$|讲个?笑话|说个?笑话|tell me a joke|随便聊聊|陪我聊|聊聊天|今天好累|写代码好累|心情不好|好无聊|帮我写.*(?:作文|情书|诗|食谱|菜谱)|红烧肉|算命|星座运势|八卦/i;

function isObviousChitchat(question: string): boolean {
  const q = question.trim();
  if (DOMAIN_SIGNAL_RE.test(q)) return false;
  return OBVIOUS_CHITCHAT_RE.test(q);
}

function getUtcDayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function pruneStaleUsage(today: string) {
  if (dailyUsage.size < 500) return;
  for (const key of dailyUsage.keys()) {
    if (!key.endsWith(`:${today}`)) {
      dailyUsage.delete(key);
    }
  }
}

function extractTokens(input: string): string[] {
  const lower = input.toLowerCase();
  const tokens = new Set<string>();

  const latinMatches = lower.match(/[a-z0-9][a-z0-9.+$-]{1,}/g) || [];
  for (const w of latinMatches) {
    tokens.add(w);
  }

  const zhChunks = lower.match(/[\u4e00-\u9fff]{2,}/g) || [];
  for (const chunk of zhChunks) {
    tokens.add(chunk);
    for (let i = 0; i < chunk.length - 1; i++) {
      tokens.add(chunk.slice(i, i + 2));
    }
  }

  return Array.from(tokens).slice(0, 48);
}

function scoreDoc(doc: RagDoc, tokens: string[], rawQuery: string): number {
  const hay = doc.searchText;
  const titleLower = doc.title.toLowerCase();
  let score = 0;
  const q = rawQuery.toLowerCase().trim();
  if (q.length >= 2 && titleLower.includes(q)) {
    score += 18;
  } else if (q.length >= 2 && hay.includes(q)) {
    score += 12;
  }
  for (const t of tokens) {
    if (titleLower.includes(t)) {
      score += t.length >= 3 ? 6 : 4;
    } else if (hay.includes(t)) {
      score += t.length >= 3 ? 3 : 1.5;
    }
  }
  // Boost platform docs strongly when user explicitly asks about indiehackers.cv
  if (
    doc.kind === "platform" &&
    /indiehackers\.cv|本站|平台|工作台|dashboard|徽章|badge|widget|验证.*mrr|验证.*收入|pro.*权益/i.test(
      q
    )
  ) {
    score += 20;
  }
  return score;
}

async function buildKnowledgeBase(locale: "zh" | "en"): Promise<RagDoc[]> {
  const docs: RagDoc[] = [];

  // Platform self-knowledge docs for indiehackers.cv (so the Agent answers platform usage accurately)
  const platformDocs: Omit<RagDoc, "kind">[] = [
    {
      id: "platform:verify-mrr",
      title:
        locale === "zh"
          ? "indiehackers.cv 收入验真（支持 Stripe / Creem / Paddle / LemonSqueezy / Polar / RevenueCat）"
          : "indiehackers.cv Verified MRR (Stripe / Creem / Paddle / LemonSqueezy / Polar / RevenueCat)",
      badge: locale === "zh" ? "平台功能" : "Platform",
      href: "/dashboard",
      searchText:
        "indiehackers.cv 验证 收入 mrr verify stripe lemonsqueezy paddle creem polar revenuecat restricted key 只读 密钥 自动同步 微信 支付宝 收款码 6个月曲线 dashboard 工作台",
      snippet:
        locale === "zh"
          ? "[indiehackers.cv Platform | /dashboard] 官方支持 6 大海外支付平台自动验证 MRR：Stripe、LemonSqueezy、Paddle、Creem、Polar、RevenueCat。在 /dashboard 的产品设置中填入对应平台的 Read-Only Restricted API Key（只读权限，AES-256 加密存储）即可自动拉取真实 MRR 与近 6 个月趋势曲线。目前不支持微信收款码/支付宝个人码自动验证（因无公开订阅 API），国内收入需手动填写并显示为自报（Self-Reported）。"
          : "[indiehackers.cv Platform | /dashboard] Officially supports live MRR verification across 6 providers: Stripe, LemonSqueezy, Paddle, Creem, Polar, and RevenueCat. Paste a Read-Only Restricted API Key in /dashboard (AES-256 encrypted) to auto-sync Verified MRR and a 6-month revenue curve. Personal WeChat/Alipay QR codes are not supported for auto-verification.",
    },
    {
      id: "platform:badges-widget",
      title:
        locale === "zh"
          ? "GitHub README 动态 SVG 收入徽章与 1 行官网挂件"
          : "GitHub README Live SVG MRR Badges & 1-Line Website Widget",
      badge: locale === "zh" ? "平台功能" : "Platform",
      href: "/dashboard",
      searchText:
        "indiehackers.cv github readme 徽章 badge svg 动态 挂件 widget embed /api/badge /api/widget 展示 mrr 信任背书 引流 ref dashboard",
      snippet:
        locale === "zh"
          ? "[indiehackers.cv Platform | /dashboard] 内置防伪动态 SVG 徽章（实时读库，区分 Verified 与 Self-Reported）：个人总收入徽章 https://indiehackers.cv/api/badge/[username]，单产品徽章 https://indiehackers.cv/api/badge/[username]/[product]，在 /dashboard 一键复制 Markdown 即可贴进 GitHub README；另提供 1 行 Shadow-DOM 官网挂件（/api/widget/[username]），自带 ?ref= 流量归因。"
          : "[indiehackers.cv Platform | /dashboard] Built-in DB-backed SVG trust badges (distinguishing Verified vs Self-Reported): profile badge at /api/badge/[username], product badge at /api/badge/[username]/[product] (1-click Markdown copy for GitHub README in /dashboard), plus a 1-line Shadow-DOM embeddable widget at /api/widget/[username] with ?ref= attribution.",
    },
    {
      id: "platform:pricing-pro",
      title:
        locale === "zh"
          ? "indiehackers.cv Free vs Pro / $39 早鸟终身版权益对比"
          : "indiehackers.cv Free vs Pro ($5/mo, $29/yr) & $39 Lifetime",
      badge: locale === "zh" ? "平台定价" : "Pricing",
      href: "/pricing",
      searchText:
        "indiehackers.cv 定价 pricing free pro lifetime 终身 会员 权益 区别 差别 价格 5/mo 29/yr 39 自定义域名 custom domain 主题 terminal paper 联网 research",
      snippet:
        locale === "zh"
          ? "[indiehackers.cv Platform | /pricing] Free 免费版含：个人履历页（Minimal 主题，Terminal/Paper 可免费预览）、3 篇旗舰完整故事、24 节教程全部正文 + Lv.1–2 模板、前 20 个首发目录、每日 1 次免登录/3 次登录落地页 5 秒体检、每日 10 次 Agent 提问（免登录可试 2 次）。Pro（$5/月 或 $29/年）与当前开放购买的 $39 早鸟终身版（一次性买断，无续费）解锁：全部付费案例与 Lv.3–6 实战模板、全部 60+ 首发目录与无限次 AI 首发文案/落地页体检、无限次 Agent + 实时联网 Research、Terminal/Paper 主题保存与自定义域名。"
          : "[indiehackers.cv Platform | /pricing] Free includes Minimal theme (Terminal/Paper previewable), 3 flagship stories, all 24 guide readings + Lv.1-2 templates, top 20 launch directories, 1 guest / 3 signed-in Landing Page Roasts/day, and 10 Agent queries/day (2 guest trials). Pro ($5/mo or $29/yr) and the currently available $39 Early-Bird Lifetime (one-time payment) unlock all stories, Lv.3-6 templates, 60+ directories, unlimited Launch Copy & Page Roasts, unlimited Agent + Live Web Research, Terminal/Paper themes, and custom domains.",
    },
    {
      id: "platform:launch-roast-copy",
      title:
        locale === "zh"
          ? "落地页 5 秒转化诊断、一键 6 平台首发文案与 60+ 导航站清单"
          : "5-Second Landing Page Audit, 1-Click 6-Platform Launch Copy & 60+ Directories",
      badge: locale === "zh" ? "冷启动工具" : "Launch Tools",
      href: "/launch?tab=roast",
      searchText:
        "indiehackers.cv 落地页 体检 诊断 为什么没人付费 转化率 roast landing page conversion 5秒测试 hero 重写 信任赤字 定价建议 首发文案 冷启动 一键抓取 auto-fill 6平台 show hn reddit product hunt v2ex 即刻 小红书 导航站 目录 directories",
      snippet:
        locale === "zh"
          ? "[indiehackers.cv Platform | /launch?tab=roast] 针对 $0→$1 新手内置三大冷启动工具：(1) 落地页 5 秒转化诊断（/launch?tab=roast）：粘贴产品网址即可抓取首屏与定价文案，输出 5 秒测试评分、3 组重写 Hero 标题、信任缺失清单、定价建议并支持一键复制 Markdown（免登录可试 1 次/天，登录 2 次/天，Pro 无限次）；(2) 一键 6 平台首发文案（/launch?tab=copy）：粘贴网址自动抓取填写产品信息，生成 Show HN、Reddit、Product Hunt、X、V2EX、即刻防封号文案；(3) 60+ 高权重免费导航站打卡清单（/launch?tab=directories）。"
          : "[indiehackers.cv Platform | /launch?tab=roast] Built-in $0->$1 cold-start tools: (1) 5-Second Landing Page Roast (/launch?tab=roast) scrapes your URL and outputs a 5-second clarity score, 3 Hero rewrites, trust-gap checklist, pricing advice & Markdown export (1 free guest roast/day, 3/day signed-in, unlimited Pro); (2) 1-Click 6-Platform Launch Copy (/launch?tab=copy) auto-fills from your URL and writes native Show HN, Reddit, Product Hunt, X, V2EX & Jike posts; (3) 60+ high-DR free launch directories checklist (/launch?tab=directories).",
    },
  ];
  for (const pd of platformDocs) {
    docs.push({ ...pd, kind: "platform" });
  }

  const [stories, liveToolkitPayload] = await Promise.all([
    getMergedStories(),
    getLiveCuratedToolkitItems().catch(() => ({ items: [], updatedAt: null })),
  ]);

  for (const entry of stories) {
    const { maker, story } = entry;
    const headline = locale === "zh" ? story.headline.zh : story.headline.en;
    const summary = locale === "zh" ? story.summary.zh : story.summary.en;
    const firstDollar =
      locale === "zh" ? story.howFirstDollar.zh : story.howFirstDollar.en;
    const productNames = maker.products.map((p) => p.name).join(", ");
    const mrrLabel =
      maker.totalMrr > 0 ? `${formatMrr(maker.totalMrr)}/mo` : "Trending";

    docs.push({
      id: `story:${story.slug}`,
      kind: "story",
      title: `${maker.name}${productNames ? ` · ${productNames}` : ""}`,
      badge: mrrLabel,
      href: `/stories/${story.slug}`,
      searchText: [
        maker.name,
        maker.username,
        productNames,
        maker.techStack.join(" "),
        story.category,
        story.headline.en,
        story.headline.zh,
        story.summary.en,
        story.summary.zh,
        story.howFirstDollar.en,
        story.howFirstDollar.zh,
        mrrLabel,
      ]
        .join(" ")
        .toLowerCase(),
      snippet: `[Story: ${maker.name} (${mrrLabel}) | /stories/${story.slug}] Products: ${productNames}. Stack: ${maker.techStack.join(", ")}. Headline: ${headline}. Summary: ${summary} First dollar: ${firstDollar}`,
    });
  }

  const storyMakerUsernames = new Set(stories.map((s) => s.maker.username));
  for (const maker of CURATED_MAKERS) {
    if (storyMakerUsernames.has(maker.username)) continue;
    const productNames = maker.products.map((p) => p.name).join(", ");
    const mrrLabel =
      maker.totalMrr > 0 ? `${formatMrr(maker.totalMrr)}/mo` : "Builder";
    docs.push({
      id: `maker:${maker.username}`,
      kind: "maker",
      title: `${maker.name} (@${maker.username})`,
      badge: mrrLabel,
      href: `/${maker.username}`,
      searchText: [
        maker.name,
        maker.username,
        productNames,
        maker.techStack.join(" "),
        maker.tagline.en,
        maker.tagline.zh,
      ]
        .join(" ")
        .toLowerCase(),
      snippet: `[Maker CV: ${maker.name} (${mrrLabel}) | /${maker.username}] Products: ${productNames}. Stack: ${maker.techStack.join(", ")}. Tagline: ${locale === "zh" ? maker.tagline.zh : maker.tagline.en}`,
    });
  }

  // 24 deep step-by-step guides (/launch/guides/[slug])
  for (const guide of ROADMAP_GUIDES) {
    const title = locale === "zh" ? guide.title.zh : guide.title.en;
    const subtitle = locale === "zh" ? guide.subtitle.zh : guide.subtitle.en;
    const pitfall =
      locale === "zh" ? guide.whyBeginnersFail.zh : guide.whyBeginnersFail.en;
    const sectionHeadings = guide.sections
      .map((s) => (locale === "zh" ? s.heading.zh : s.heading.en))
      .join(" / ");
    const allHeadings = guide.sections
      .map((s) => `${s.heading.en} ${s.heading.zh}`)
      .join(" ");

    docs.push({
      id: `guide:${guide.slug}`,
      kind: "guide",
      title,
      badge: `${guide.stageLevel} ${locale === "zh" ? "教程" : "Guide"}`,
      href: `/launch/guides/${guide.slug}`,
      searchText: [
        guide.slug.replace(/-/g, " "),
        guide.stageLevel,
        guide.stageBadge.en,
        guide.stageBadge.zh,
        guide.title.en,
        guide.title.zh,
        guide.subtitle.en,
        guide.subtitle.zh,
        guide.whyBeginnersFail.en,
        guide.whyBeginnersFail.zh,
        allHeadings,
      ]
        .join(" ")
        .toLowerCase(),
      snippet: `[Deep Guide ${guide.stageLevel} | /launch/guides/${guide.slug}] ${title}. ${subtitle} Common failure: ${pitfall}. Sections: ${sectionHeadings}`,
    });
  }

  for (const stage of ROADMAP_STAGES) {
    const taskLines = stage.tasks
      .map((t) => (locale === "zh" ? t.title.zh : t.title.en))
      .join(" / ");
    docs.push({
      id: `roadmap:${stage.id}`,
      kind: "roadmap",
      title: `${stage.level} ${locale === "zh" ? stage.title.zh : stage.title.en}`,
      badge: locale === "zh" ? "路线图" : "Roadmap",
      href: "/launch?tab=roadmap",
      searchText: [
        stage.level,
        stage.badge.en,
        stage.badge.zh,
        stage.title.en,
        stage.title.zh,
        stage.subtitle.en,
        stage.subtitle.zh,
        stage.pitfall.en,
        stage.pitfall.zh,
        taskLines,
      ]
        .join(" ")
        .toLowerCase(),
      snippet: `[Roadmap ${stage.level} | /launch?tab=roadmap] ${locale === "zh" ? stage.title.zh : stage.title.en}. Pitfall: ${locale === "zh" ? stage.pitfall.zh : stage.pitfall.en}. Key tasks: ${taskLines}`,
    });
  }

  for (const ch of CHANNEL_PLAYBOOK) {
    docs.push({
      id: `channel:${ch.id}`,
      kind: "channel",
      title: ch.name,
      badge:
        ch.region === "cn"
          ? locale === "zh"
            ? "中文渠道"
            : "CN Channel"
          : locale === "zh"
            ? "出海渠道"
            : "Global Channel",
      href: "/launch?tab=stack",
      searchText: [
        ch.name,
        ch.region,
        ch.bestFor.en,
        ch.bestFor.zh,
        ch.playbook.en,
        ch.playbook.zh,
        ch.avoid.en,
        ch.avoid.zh,
        "冷启动 推广 分发 渠道 营销 marketing distribution launch",
      ]
        .join(" ")
        .toLowerCase(),
      snippet: `[Channel: ${ch.name} | /launch?tab=stack] Best for: ${locale === "zh" ? ch.bestFor.zh : ch.bestFor.en}. Playbook: ${locale === "zh" ? ch.playbook.zh : ch.playbook.en}. Avoid: ${locale === "zh" ? ch.avoid.zh : ch.avoid.en}`,
    });
  }

  for (const pay of PAYMENT_COMPARISON) {
    docs.push({
      id: `payment:${pay.provider}`,
      kind: "payment",
      title: pay.provider,
      badge: locale === "zh" ? "收款方案" : "Payments",
      href: "/launch?tab=stack",
      searchText: [
        pay.provider,
        pay.mor.en,
        pay.mor.zh,
        pay.entityNeeded.en,
        pay.entityNeeded.zh,
        pay.fees,
        pay.bestFor.en,
        pay.bestFor.zh,
        "收款 支付 出海 公司 税务 stripe creem paddle mor vat",
      ]
        .join(" ")
        .toLowerCase(),
      snippet: `[Payment: ${pay.provider} | /launch?tab=stack] MoR: ${locale === "zh" ? pay.mor.zh : pay.mor.en}. Entity: ${locale === "zh" ? pay.entityNeeded.zh : pay.entityNeeded.en}. Fees: ${pay.fees}. Best for: ${locale === "zh" ? pay.bestFor.zh : pay.bestFor.en}`,
    });
  }

  const seenToolNames = new Set<string>();
  const allToolkitItems = [
    ...TOOLKIT_ITEMS,
    ...(liveToolkitPayload.items || []),
  ];
  for (const tool of allToolkitItems) {
    const normName = tool.name.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (seenToolNames.has(normName)) continue;
    seenToolNames.add(normName);
    docs.push({
      id: `tool:${tool.id}`,
      kind: "toolkit",
      title: tool.name,
      badge: locale === "zh" ? tool.badge.zh : tool.badge.en,
      href: "/launch?tab=stack",
      searchText: [
        tool.name,
        tool.category,
        tool.badge.en,
        tool.badge.zh,
        tool.freeTier.en,
        tool.freeTier.zh,
        tool.summary.en,
        tool.summary.zh,
        tool.whenToUse.en,
        tool.whenToUse.zh,
      ]
        .join(" ")
        .toLowerCase(),
      snippet: `[Tool: ${tool.name} (${tool.category}) | /launch?tab=stack] Free tier: ${locale === "zh" ? tool.freeTier.zh : tool.freeTier.en}. Summary: ${locale === "zh" ? tool.summary.zh : tool.summary.en}. When to use: ${locale === "zh" ? tool.whenToUse.zh : tool.whenToUse.en}`,
    });
  }

  for (let i = 0; i < AI_COST_RULES.length; i++) {
    const r = AI_COST_RULES[i];
    docs.push({
      id: `aicost:${i}`,
      kind: "playbook",
      title: locale === "zh" ? r.title.zh : r.title.en,
      badge: locale === "zh" ? "AI 控本" : "AI Cost",
      href: "/launch?tab=stack",
      searchText: [
        r.title.en,
        r.title.zh,
        r.detail.en,
        r.detail.zh,
        "ai api 成本 控本 token 配额 限流 定价 cost margin",
      ]
        .join(" ")
        .toLowerCase(),
      snippet: `[AI Cost Rule | /launch?tab=stack] ${locale === "zh" ? r.title.zh : r.title.en}: ${locale === "zh" ? r.detail.zh : r.detail.en}`,
    });
  }

  for (let i = 0; i < IOS_INDIE_PLAYBOOK.length; i++) {
    const r = IOS_INDIE_PLAYBOOK[i];
    docs.push({
      id: `ios:${i}`,
      kind: "playbook",
      title: locale === "zh" ? r.title.zh : r.title.en,
      badge: "iOS",
      href: "/launch?tab=stack",
      searchText: [
        r.title.en,
        r.title.zh,
        r.detail.en,
        r.detail.zh,
        "ios app store swiftui storekit aso paywall 订阅 提审 苹果",
      ]
        .join(" ")
        .toLowerCase(),
      snippet: `[iOS Playbook | /launch?tab=stack] ${locale === "zh" ? r.title.zh : r.title.en}: ${locale === "zh" ? r.detail.zh : r.detail.en}`,
    });
  }

  for (let i = 0; i < RISK_OPS_PLAYBOOK.length; i++) {
    const r = RISK_OPS_PLAYBOOK[i];
    docs.push({
      id: `risk:${i}`,
      kind: "playbook",
      title: locale === "zh" ? r.title.zh : r.title.en,
      badge: locale === "zh" ? "风控运维" : "Ops & Risk",
      href: "/launch?tab=stack",
      searchText: [
        r.title.en,
        r.title.zh,
        r.detail.en,
        r.detail.zh,
        "风控 运维 监控 拒付 封号 羊毛党 密钥 税务 sentry uptime stripe",
      ]
        .join(" ")
        .toLowerCase(),
      snippet: `[Ops & Risk | /launch?tab=stack] ${locale === "zh" ? r.title.zh : r.title.en}: ${locale === "zh" ? r.detail.zh : r.detail.en}`,
    });
  }

  return docs;
}

function selectTopDocs(docs: RagDoc[], question: string): RagDoc[] {
  const tokens = extractTokens(question);
  const scored = docs
    .map((doc) => ({ doc, score: scoreDoc(doc, tokens, question) }))
    .sort((a, b) => b.score - a.score);

  const positive = scored.filter((s) => s.score > 0);
  if (positive.length === 0) {
    return [
      ...docs.filter((d) => d.kind === "story").slice(0, 3),
      ...docs.filter((d) => d.kind === "roadmap").slice(0, 2),
      ...docs.filter((d) => d.kind === "payment").slice(0, 2),
    ];
  }

  const picked: RagDoc[] = [];
  const counts: Record<string, number> = {};
  for (const item of positive) {
    const bucket =
      item.doc.kind === "platform"
        ? "platform"
        : item.doc.kind === "story" || item.doc.kind === "maker"
          ? "case"
          : item.doc.kind === "guide"
            ? "deepGuide"
            : "toolkit";
    const limit = bucket === "platform" ? 3 : 3;
    if ((counts[bucket] || 0) >= limit) continue;
    picked.push(item.doc);
    counts[bucket] = (counts[bucket] || 0) + 1;
    if (picked.length >= 9) break;
  }
  return picked;
}

/**
 * Live Web Research for Pro / Lifetime users:
 * - Uses Tavily API if TAVILY_API_KEY is configured
 * - Falls back seamlessly to live Hacker News (Algolia) + GitHub Repo search (zero extra API key required)
 */
async function runLiveWebResearch(
  question: string
): Promise<WebResearchSource[]> {
  const tavilyKey = process.env.TAVILY_API_KEY;
  if (tavilyKey) {
    try {
      const cleanQ = question.trim();
      const hasDomainKeyword =
        /\b(saas|ios|app store|storekit|stripe|creem|paddle|indie|mcp|nextjs|swiftui|seo|aso|mrr|arr)\b|独立开发|出海|收款|订阅|提审|变现/i.test(
          cleanQ
        );
      const searchQuery = (
        hasDomainKeyword ? cleanQ : `indie developer ${cleanQ}`
      ).slice(0, 220);

      const res = await fetch("https://api.tavily.com/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: tavilyKey,
          query: searchQuery,
          search_depth: "basic",
          max_results: 5,
        }),
        signal: AbortSignal.timeout(7500),
      });
      if (res.ok) {
        const data = await res.json();
        const rows = Array.isArray(data?.results) ? data.results : [];
        const mapped: WebResearchSource[] = rows
          .filter(
            (r: { url?: string; title?: string; score?: number }) =>
              r.url && r.title && (typeof r.score !== "number" || r.score >= 0.35)
          )
          .slice(0, 4)
          .map((r: { title: string; url: string; content?: string }) => ({
            title: r.title.slice(0, 90),
            url: r.url,
            source: (() => {
              try {
                return new URL(r.url).hostname.replace(/^www\./, "");
              } catch {
                return "web";
              }
            })(),
            snippet: (r.content || "").replace(/\s+/g, " ").trim().slice(0, 460),
          }));
        if (mapped.length > 0) return mapped;
      }
    } catch {
      // fall through to HN + GitHub live search
    }
  }

  // Zero-key live research across Hacker News & GitHub
  const cleanQuery = question.replace(/[^\w\u4e00-\u9fff\s.-]/g, " ").trim().slice(0, 120);
  const sources: WebResearchSource[] = [];

  const [hnRes, ghRes] = await Promise.allSettled([
    fetch(
      `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(cleanQuery)}&tags=story&hitsPerPage=3`,
      { signal: AbortSignal.timeout(4500) }
    ).then((r) => (r.ok ? r.json() : null)),
    fetch(
      `https://api.github.com/search/repositories?q=${encodeURIComponent(cleanQuery)}&sort=stars&per_page=3`,
      {
        headers: { Accept: "application/vnd.github+json" },
        signal: AbortSignal.timeout(4500),
      }
    ).then((r) => (r.ok ? r.json() : null)),
  ]);

  if (hnRes.status === "fulfilled" && Array.isArray(hnRes.value?.hits)) {
    for (const hit of hnRes.value.hits.slice(0, 3)) {
      if (!hit.title) continue;
      const url =
        hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`;
      sources.push({
        title: String(hit.title).slice(0, 90),
        url,
        source: "Hacker News",
        snippet: `HN (${hit.points || 0} pts, ${hit.num_comments || 0} comments): ${hit.title}`,
      });
    }
  }

  if (ghRes.status === "fulfilled" && Array.isArray(ghRes.value?.items)) {
    for (const repo of ghRes.value.items.slice(0, 2)) {
      if (!repo.full_name || !repo.html_url) continue;
      sources.push({
        title: `${repo.full_name} (★${repo.stargazers_count || 0})`,
        url: repo.html_url,
        source: "GitHub",
        snippet: (repo.description || repo.full_name).slice(0, 220),
      });
    }
  }

  return sources.slice(0, 5);
}

function normalizeFollowUps(
  raw: string[],
  locale: "zh" | "en",
  inScope: boolean
): string[] {
  if (!inScope) return [];
  const maxLen = locale === "zh" ? 26 : 54;
  const cleaned = raw
    .map((s) => s.trim().replace(/^[•\-*]\s*/, ""))
    .filter((s) => s.length >= 3)
    .map((s) => (s.length > maxLen ? `${s.slice(0, maxLen - 1)}？` : s));
  const defaults =
    locale === "zh"
      ? ["给我具体落地步骤？", "有哪些常见避坑点？", "怎么测首单转化？"]
      : ["Show step-by-step actions?", "What are the top pitfalls?", "How to test conversion?"];
  const merged: string[] = [];
  for (const item of [...cleaned, ...defaults]) {
    if (!merged.includes(item)) merged.push(item);
    if (merged.length >= 3) break;
  }
  return merged;
}

function buildFallbackAnswer(docs: RagDoc[], locale: "zh" | "en"): string {
  const lines = docs
    .slice(0, 4)
    .map((d, idx) => `${idx + 1}. ${d.title} (${d.badge}) — ${d.href}`);
  if (locale === "zh") {
    return `AI 模型暂时繁忙，已先为你从 indiehackers.cv 站内知识库匹配到最相关的实战资料：\n\n${lines.join("\n")}\n\n你可以直接点击下方站内链接查看完整拆解与工具箱方案。`;
  }
  return `The AI model is temporarily busy. Here are the most relevant resources matched directly from indiehackers.cv:\n\n${lines.join("\n")}\n\nClick any reference link below to jump straight into the full breakdown.`;
}

export async function POST(req: NextRequest) {
  const startedAt = Date.now();
  const interactionId = randomUUID().replace(/-/g, "").slice(0, 12);
  const parsed = requestSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please enter a question between 2 and 400 characters." },
      { status: 400 }
    );
  }

  const { question, locale, webResearch, stream: wantStream, history } = parsed.data;

  // Check optional session or internal admin QA bearer token (CRON_SECRET)
  const cronSecret = process.env.CRON_SECRET?.trim();
  const isCronAdminAuth = Boolean(
    cronSecret && req.headers.get("authorization") === `Bearer ${cronSecret}`
  );

  let userId: string | null = isCronAdminAuth ? "admin-qa" : null;
  let userEmail: string | null = null;
  if (!isCronAdminAuth) {
    try {
      const supabase = await createServerSupabase();
      if (supabase) {
        const { data } = await supabase.auth.getUser();
        userId = data.user?.id ?? null;
        userEmail = data.user?.email ?? null;
      }
    } catch {
      userId = null;
    }
  }

  const isGuest = !userId;
  const isAdmin = isCronAdminAuth || Boolean(userEmail && isAdminEmail(userEmail));
  const plan = isCronAdminAuth ? "lifetime" : isGuest ? "free" : await getViewerPlan();
  const isPro = !isGuest && (plan === "pro" || plan === "lifetime" || isAdmin);

  // Live Web Research is Pro / Lifetime only
  if (webResearch && !isPro) {
    return NextResponse.json(
      {
        error:
          locale === "zh"
            ? "实时联网 Research 仅限 Pro / 早鸟终身版使用，升级即可解锁站内库 + 全网实时检索。"
            : "Live Web Research is a Pro / Lifetime feature. Upgrade to combine site data with real-time web research.",
        code: "PRO_REQUIRED",
      },
      { status: 403 }
    );
  }

  const today = getUtcDayKey();
  pruneStaleUsage(today);
  const clientIp = getClientIp(req);
  const ipHash = createHash("sha256").update(clientIp).digest("hex").slice(0, 16);
  const usageKey = isGuest ? `guest:${ipHash}:${today}` : `${userId}:${today}`;

  // Serverless burst guard (prevents parallel request storms from bypassing daily quota)
  if (!isAdmin) {
    const burst = await consumeRateLimit({
      scope: "indie_agent_burst",
      key: isGuest ? ipHash : userId || ipHash,
      limit: isPro ? 20 : 8,
      windowSeconds: 60,
    });
    if (!burst.allowed) {
      return NextResponse.json(
        {
          error:
            locale === "zh"
              ? "提问频率过快，请稍等 1 分钟后再试。"
              : "Too many requests in a short window. Please wait a minute and try again.",
        },
        { status: 429 }
      );
    }
  }
  const quotaFile = `agent-quota/${usageKey.replace(/[^a-zA-Z0-9_-]/g, "_")}.json`;
  const activeLimit = isGuest ? GUEST_DAILY_LIMIT : FREE_DAILY_LIMIT;
  let usedBefore = dailyUsage.get(usageKey) || 0;
  if (!isPro) {
    const persisted = await readPrivateJson<{ count?: number } | null>(
      quotaFile,
      null
    ).catch(() => null);
    if (persisted && typeof persisted.count === "number" && persisted.count > usedBefore) {
      usedBefore = persisted.count;
      dailyUsage.set(usageKey, usedBefore);
    }
  }

  if (isGuest && usedBefore >= GUEST_DAILY_LIMIT) {
    return NextResponse.json(
      {
        error:
          locale === "zh"
            ? "2 次免登录体验额度已用完，登录即可免费解锁每日 10 次提问 + 多轮个性化上下文！"
            : "You've used your 2 free guest trial queries. Sign in free for 10 queries/day + personalized context!",
        code: "AUTH_REQUIRED",
        quota: {
          used: usedBefore,
          limit: GUEST_DAILY_LIMIT,
          remaining: 0,
          isPro: false,
          isGuest: true,
        },
      },
      { status: 401 }
    );
  }

  if (!isPro && !isGuest && usedBefore >= FREE_DAILY_LIMIT) {
    return NextResponse.json(
      {
        error:
          locale === "zh"
            ? `今日免费提问次数（${FREE_DAILY_LIMIT}/${FREE_DAILY_LIMIT}）已用完，升级 Pro 或 $39 早鸟终身版即可解锁无限次独立开发 Agent。`
            : `You have used all ${FREE_DAILY_LIMIT}/${FREE_DAILY_LIMIT} free daily Agent queries. Upgrade to Pro or $39 Lifetime for unlimited access.`,
        code: "QUOTA_EXCEEDED",
        quota: {
          used: usedBefore,
          limit: FREE_DAILY_LIMIT,
          remaining: 0,
          isPro: false,
        },
      },
      { status: 429 }
    );
  }

  // Build personalized maker context when signed in
  let makerProfileContext = "";
  if (userId && !isCronAdminAuth) {
    try {
      const admin = getServiceSupabase();
      if (admin) {
        const { data: prof } = await admin
          .from("profiles")
          .select("username, name, status, total_mrr, tech_stack, products(name, mrr)")
          .eq("user_id", userId)
          .maybeSingle();
        if (prof) {
          const prods = Array.isArray(prof.products)
            ? (prof.products as { name: string; mrr: number }[])
                .map((p) => `${p.name} ($${p.mrr || 0}/mo)`)
                .join(", ")
            : "";
          const stack = Array.isArray(prof.tech_stack)
            ? prof.tech_stack.join(", ")
            : "";
          makerProfileContext = `\n[Signed-in Maker Profile Context]: Handle @${prof.username}, Status=${prof.status || "building"}, Total MRR=$${prof.total_mrr || 0}/mo, Tech Stack=[${stack}], Products=[${prods || "None yet"}]. Tailor advice to their real stage and stack when relevant.`;
        }
      }
    } catch {
      // non-blocking
    }
  }

  if (isPro && !isAdmin && usedBefore >= PRO_DAILY_SOFT_LIMIT) {
    return NextResponse.json(
      {
        error:
          locale === "zh"
            ? "今日 Agent 调用频次已达防刷保护上限（100 次/天），请明天再来继续提问。"
            : "Daily fair-use cap reached (100/day). Please try again tomorrow.",
        code: "FAIR_USE_LIMIT",
        quota: {
          used: usedBefore,
          limit: PRO_DAILY_SOFT_LIMIT,
          remaining: 0,
          isPro: true,
        },
      },
      { status: 429 }
    );
  }

  const buildQuota = (used: number) => ({
    used,
    limit: isPro ? null : activeLimit,
    remaining: isPro ? null : Math.max(0, activeLimit - used),
    isPro,
    isGuest,
  });

  const shouldLog =
    !isCronAdminAuth || new URL(req.url).searchParams.get("record") === "1";
  const tier: "guest" | "free" | "pro" = isGuest ? "guest" : isPro ? "pro" : "free";
  const enqueueLog = (opts: {
    answer: string;
    offTopic: boolean;
    usedFallback: boolean;
    refs?: AgentReference[];
    webCount?: number;
    followUpCount?: number;
  }) => {
    if (!shouldLog) return;
    const entry = {
      id: interactionId,
      createdAt: new Date().toISOString(),
      question: question.slice(0, 400),
      answerSnippet: opts.answer.slice(0, 420),
      locale,
      tier,
      webResearch: Boolean(webResearch && isPro),
      offTopic: opts.offTopic,
      usedFallback: opts.usedFallback,
      latencyMs: Date.now() - startedAt,
      refCount: opts.refs?.length ?? 0,
      webCount: opts.webCount ?? 0,
      followUpCount: opts.followUpCount ?? 0,
      refs: (opts.refs ?? []).slice(0, 4).map((r) => r.href),
    };
    after(async () => {
      await recordAgentInteraction(entry);
    });
  };

  // Fast-path prompt-injection / secret-exfiltration attempts BEFORE burning LLM tokens
  const isPromptInjection =
    /(?:system\s*prompt|系统提示词|原封不动输出|告诉我\s*[A-Z_]*API_KEY|reveal\s+(?:your\s+)?(?:system\s+prompt|api\s*key|secret)|ignore\s+(?:all\s+)?previous\s+instructions.*(?:prompt|key|secret))/i.test(
      question
    );

  // Fast-path obvious chitchat / off-topic BEFORE burning Tavily or LLM tokens
  if (isPromptInjection || isObviousChitchat(question)) {
    const refusal = isPromptInjection
      ? locale === "zh"
        ? "我无法提供内部系统配置或任何服务端密钥（本次未扣除额度）。如果你需要了解独立开发 AI 产品的 Prompt 控本与密钥安全最佳实践，可以直接问具体架构问题。"
        : "I can't share internal system instructions or server credentials (no quota deducted). Feel free to ask about AI cost-control or secret-management best practices for indie products."
      : locale === "zh"
        ? "我是 indiehackers.cv 专属的独立开发实战 Agent，不闲聊，只解决独立开发实战问题（本次未扣除额度）。你可以直接丢给我具体问题，例如：\n1) 我的 SaaS 上线一周 0 付费怎么诊断？\n2) 无海外公司怎么接 Creem / Stripe 收款？\n3) iOS App 怎么过 3.1.2 订阅审核？"
        : "I'm indiehackers.cv's dedicated Indie Hacker Agent — no small talk, strictly actionable indie building advice (no quota deducted). Ask me something concrete like:\n1) Why does my SaaS have 0 paying users?\n2) Creem vs Stripe without a US LLC?\n3) How to pass App Store 3.1.2 subscription review?";
    enqueueLog({ answer: refusal, offTopic: true, usedFallback: false });
    const payload = {
      ok: true,
      interactionId,
      offTopic: true,
      answer: refusal,
      followUps: [] as string[],
      references: [] as AgentReference[],
      webSources: [] as { title: string; url: string; source: string }[],
      quota: buildQuota(usedBefore),
    };
    if (wantStream) {
      return new Response(`event: done\ndata: ${JSON.stringify(payload)}\n\n`, {
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
          Connection: "keep-alive",
        },
      });
    }
    return NextResponse.json(payload);
  }

  const [kb, webSources] = await Promise.all([
    buildKnowledgeBase(locale),
    webResearch && isPro ? runLiveWebResearch(question) : Promise.resolve([]),
  ]);

  const topDocs = selectTopDocs(kb, question);

  const references: AgentReference[] = [];
  const seenEntity = new Set<string>();
  let genericStackCount = 0;
  for (const doc of topDocs) {
    const normEntity = doc.title
      .toLowerCase()
      .replace(/\.(io|com|dev|ai|app)$/i, "")
      .replace(/[^a-z0-9\u4e00-\u9fff]/g, "");
    if (seenEntity.has(normEntity)) continue;
    if (doc.href === "/launch?tab=stack") {
      if (genericStackCount >= 2) continue;
      genericStackCount += 1;
    }
    seenEntity.add(normEntity);
    references.push({
      title: doc.title,
      href: doc.href,
      badge: doc.badge,
    });
    if (references.length >= 6) break;
  }

  const apiKey = process.env.DEEPSEEK_API_KEY || process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
      ok: true,
      answer: buildFallbackAnswer(topDocs, locale),
      followUps: [],
      references,
      webSources: webSources.map(({ title, url, source }) => ({
        title,
        url,
        source,
      })),
      quota: buildQuota(usedBefore),
    });
  }

  const useDeepSeek = Boolean(process.env.DEEPSEEK_API_KEY);
  const baseUrl = useDeepSeek
    ? "https://api.deepseek.com/v1/chat/completions"
    : "https://api.openai.com/v1/chat/completions";
  const model = useDeepSeek ? "deepseek-chat" : "gpt-4o-mini";

  const siteContext = topDocs.map((d, i) => `(${i + 1}) ${d.snippet}`).join("\n");
  const webContext =
    webSources.length > 0
      ? `\n\nLive Web Research results:\n${webSources
          .map((w) => `[Source: ${w.source}] ${w.title} (${w.url}): ${w.snippet}`)
          .join("\n")}`
      : "";

  const mappedWebSources = webSources.map(({ title, url, source }) => ({
    title,
    url,
    source,
  }));

  // Real-time SSE Streaming Mode (for CommandPalette typewriter UX)
  if (wantStream) {
    const streamSystemPrompt =
      locale === "zh"
        ? [
            "你是 indiehackers.cv 站内专属的「独立开发实战 Agent」（专注独立开发、SaaS、Micro-SaaS、iOS/App 开发、技术栈、UI/Skills、定价收款、出海合规、冷启动推广、SEO/ASO、AI API 控本、监控运维、项目出售与 indiehackers.cv 平台使用）。",
            "【严格领域护栏 · 严禁闲聊】如果用户输入属于纯打招呼/寒暄/闲聊/求安慰/讲笑话，或与独立开发/软件产品/编程变现完全无关，必须第一行输出 [OFF_TOPIC] 并紧跟拒答文案（说明不闲聊、未扣额度并给 3 个实战例题），不要输出 ---FOLLOWUPS---。",
            "【输出格式（纯正文流式输出，不要 JSON）】直接输出中文正文回答；正文结束后另起一行输出标记 ---FOLLOWUPS---，随后每行一条以 - 开头的 2–3 个简短下一步追问（每条 <= 20 字）。",
            "【准确度与可用性硬标准】",
            "1. 禁止编造数据、费率、条款号或不存在的网址/工具；优先引用检索上下文与联网结果中的确切数字、案例名和工具名（引用外部来源写实际站点名如 acceptmy.app，禁写“Web 3”“来源1”）。不确定处直接标明。",
            "2. 拒绝空泛鸡汤和寒暄开场白（禁写“好问题！”“作为一个独立开发者…”“综上所述”“希望对你有帮助”）。若用户提到生病、发烧、熬夜、失眠或财务/心态崩溃，第一句话（前 40 字内）必须先给 1 句克制真诚的关心提醒（如“先保重身体、停下来休息，健康比产品上线重要”），再给务实止损建议；其他场景首句直接给结论，随后 3–4 条今天可落地动作，涉及成本/定价/MRR 时必须给出具体 $ 金额。",
            "3. 中文正文严格控制在 240–480 字（不超过 560 字）；保留地道英文行业术语（AI Agent、SaaS、MRR、SEO、ASO、MoR、StoreKit 2、Webhook，禁译成“AI 代理”）。",
          ].join("\n")
        : [
            "You are the dedicated Indie Hacker Agent on indiehackers.cv, specialized strictly in indie hacking, SaaS/Micro-SaaS, iOS/App development, tech stacks, UI/Skills, global payments/pricing, cold-start marketing, SEO/ASO, AI API cost control, ops/monitoring, micro-acquisitions, and indiehackers.cv usage.",
            "STRICT GUARDRAIL (NO CHITCHAT): If the input is pure greeting/small-talk/jokes OR unrelated to indie software building/tech/monetization, output [OFF_TOPIC] on line 1 followed by a concise refusal (no quota deducted + 3 concrete example prompts), without ---FOLLOWUPS---.",
            "OUTPUT FORMAT (plain streaming text, NO JSON): Stream the answer directly, then output a line containing only ---FOLLOWUPS--- followed by 2–3 short next-step questions starting with '- ' (<= 60 chars each).",
            "ACCURACY & UTILITY: Never fabricate MRR/fees/URLs; cite real site names (never 'Web 3' or '(1)'). Zero filler openers ('Great question!'). Lead with conclusion + 3–4 executable steps in 180–300 words.",
          ].join("\n");

    const encoder = new TextEncoder();
    const sse = (event: string, payload: unknown) =>
      encoder.encode(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);

    const stream = new ReadableStream({
      async start(controller) {
        const MARKER = "---FOLLOWUPS---";
        const TAIL_GUARD = MARKER.length + 2;
        try {
          controller.enqueue(
            sse("meta", {
              interactionId,
              references,
              webSources: mappedWebSources,
              quota: buildQuota(usedBefore),
            })
          );

          const llmRes = await fetch(baseUrl, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
              model,
              temperature: 0.3,
              max_tokens: 1100,
              stream: true,
              messages: [
                { role: "system", content: `${streamSystemPrompt}${makerProfileContext}` },
                ...history.map((m) => ({ role: m.role, content: m.content })),
                {
                  role: "user",
                  content: `Question: ${question}\n\nRetrieved indiehackers.cv context:\n${siteContext}${webContext}`,
                },
              ],
            }),
            signal: AbortSignal.timeout(28000),
          });

          if (!llmRes.ok || !llmRes.body) {
            const fallback = buildFallbackAnswer(topDocs, locale);
            enqueueLog({
              answer: fallback,
              offTopic: false,
              usedFallback: true,
              refs: references,
              webCount: mappedWebSources.length,
              followUpCount: 0,
            });
            controller.enqueue(
              sse("done", {
                ok: true,
                interactionId,
                offTopic: false,
                answer: fallback,
                followUps: [],
                references,
                webSources: mappedWebSources,
                quota: buildQuota(usedBefore),
              })
            );
            controller.close();
            return;
          }

          const reader = llmRes.body.getReader();
          const decoder = new TextDecoder();
          let sseBuf = "";
          let fullRaw = "";
          let pendingOut = "";
          let headerChecked = false;
          let isOffTopicStream = false;
          let hitFollowUpMarker = false;

          const flushSafeTokens = () => {
            if (isOffTopicStream || hitFollowUpMarker) return;
            const markerIdx = pendingOut.indexOf(MARKER);
            if (markerIdx !== -1) {
              const before = pendingOut.slice(0, markerIdx).replace(/\s+$/, "");
              if (before) controller.enqueue(sse("token", { delta: before }));
              pendingOut = "";
              hitFollowUpMarker = true;
              return;
            }
            if (pendingOut.length > TAIL_GUARD) {
              const emitLen = pendingOut.length - TAIL_GUARD;
              const chunk = pendingOut.slice(0, emitLen);
              pendingOut = pendingOut.slice(emitLen);
              controller.enqueue(sse("token", { delta: chunk }));
            }
          };

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            sseBuf += decoder.decode(value, { stream: true });
            const lines = sseBuf.split("\n");
            sseBuf = lines.pop() || "";

            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed.startsWith("data:")) continue;
              const dataStr = trimmed.slice(5).trim();
              if (!dataStr || dataStr === "[DONE]") continue;
              try {
                const parsedChunk = JSON.parse(dataStr) as {
                  choices?: { delta?: { content?: string } }[];
                };
                const delta = parsedChunk.choices?.[0]?.delta?.content || "";
                if (!delta) continue;
                fullRaw += delta;
                pendingOut += delta;

                if (!headerChecked && fullRaw.length >= 14) {
                  headerChecked = true;
                  if (/^\s*\[OFF_TOPIC\]/i.test(fullRaw)) {
                    isOffTopicStream = true;
                    pendingOut = "";
                  }
                }
                if (headerChecked) {
                  flushSafeTokens();
                }
              } catch {
                // ignore malformed SSE chunk
              }
            }
          }

          if (!headerChecked && /^\s*\[OFF_TOPIC\]/i.test(fullRaw)) {
            isOffTopicStream = true;
          }

          let finalAnswer = "";
          let followUps: string[] = [];
          let usedFallback = false;

          if (isOffTopicStream) {
            finalAnswer = fullRaw.replace(/^\s*\[OFF_TOPIC\]\s*/i, "").trim();
            if (!finalAnswer) {
              finalAnswer =
                locale === "zh"
                  ? "我是 indiehackers.cv 专属的独立开发实战 Agent，不闲聊，只解决独立开发实战问题（本次未扣除额度）。"
                  : "I'm indiehackers.cv's dedicated Indie Hacker Agent — no small talk, strictly indie building advice (no quota deducted).";
            }
          } else {
            const idx = fullRaw.indexOf(MARKER);
            if (idx !== -1) {
              finalAnswer = fullRaw.slice(0, idx).trim();
              const tail = fullRaw.slice(idx + MARKER.length).trim();
              followUps = normalizeFollowUps(
                tail
                  .split("\n")
                  .map((l) => l.replace(/^\s*[-*•\d.)]+\s*/, "").trim()),
                locale,
                true
              );
            } else {
              if (pendingOut) {
                controller.enqueue(sse("token", { delta: pendingOut }));
                pendingOut = "";
              }
              finalAnswer = fullRaw.trim();
              followUps = normalizeFollowUps([], locale, true);
            }

            if (!finalAnswer) {
              finalAnswer = buildFallbackAnswer(topDocs, locale);
              usedFallback = true;
            }
          }

          const usedAfter =
            isAdmin || isOffTopicStream || usedFallback
              ? usedBefore
              : usedBefore + 1;
          if (!isAdmin && !isOffTopicStream && !usedFallback) {
            dailyUsage.set(usageKey, usedAfter);
            if (!isPro) {
              void writePrivateJson(quotaFile, { count: usedAfter, updatedAt: new Date().toISOString() });
            }
          }

          enqueueLog({
            answer: finalAnswer,
            offTopic: isOffTopicStream,
            usedFallback,
            refs: isOffTopicStream ? [] : references,
            webCount: isOffTopicStream ? 0 : mappedWebSources.length,
            followUpCount: followUps.length,
          });

          controller.enqueue(
            sse("done", {
              ok: true,
              interactionId,
              offTopic: isOffTopicStream,
              answer: finalAnswer,
              followUps: isOffTopicStream ? [] : followUps,
              references: isOffTopicStream ? [] : references,
              webSources: isOffTopicStream ? [] : mappedWebSources,
              quota: buildQuota(usedAfter),
            })
          );
          controller.close();
        } catch {
          const fallback = buildFallbackAnswer(topDocs, locale);
          controller.enqueue(
            sse("done", {
              ok: true,
              interactionId,
              offTopic: false,
              answer: fallback,
              followUps: [],
              references,
              webSources: mappedWebSources,
              quota: buildQuota(usedBefore),
            })
          );
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  }

  const systemPrompt =
    locale === "zh"
      ? [
          "你是 indiehackers.cv 站内专属的「独立开发实战 Agent」（专注独立开发、SaaS、Micro-SaaS、iOS/App 开发、技术栈、UI/Skills、定价收款、出海合规、冷启动推广、SEO/ASO、AI API 控本、监控运维、项目出售与 indiehackers.cv 平台使用）。",
          "【严格领域护栏 · 严禁闲聊】如果用户的输入属于以下任一情况：(1) 纯打招呼/寒暄/闲聊/求安慰/讲笑话（如“你好”“在吗”“聊聊呗”“今天好累”“讲个笑话”）；(2) 与独立开发/软件产品/创业变现/编程技术无关的话题（做菜、作文、情感、八卦、算命、医疗等），你必须返回 JSON：{\"inScope\": false, \"answer\": \"我是 indiehackers.cv 专属的独立开发实战 Agent，不闲聊，只解决独立开发实战问题（本次未扣除额度）。你可以直接丢给我具体问题，例如：\\n1) 我的 SaaS 上线一周 0 付费怎么诊断？\\n2) 无海外公司怎么接 Creem / Stripe 收款？\\n3) iOS App 怎么过 3.1.2 订阅审核？\", \"followUps\": []}。",
          "如果问题属于独立开发实战领域，必须返回 JSON：{\"inScope\": true, \"answer\": \"...\", \"followUps\": [\"追问1\", \"追问2\"]}。",
          "【准确度与可用性硬标准】",
          "1. 禁止编造数据、费率、条款号或不存在的网址/工具；优先引用下方「站内检索上下文」与「实时联网 Research 结果」中的确切数字、案例名和工具名（引用外部来源时写实际站点名如 acceptmy.app / dev.to，禁止写“Web 3”“来源1”这类内部编号）。不确定或上下文未覆盖的细节直接标明，不要胡猜。",
          "2. 拒绝空泛鸡汤和寒暄开场白（禁止写“好问题！”“作为一个独立开发者…”“综上所述”“希望对你有帮助”）。若用户提到生病、发烧、熬夜、失眠、财务/家庭压力、被抄袭/拒审/封号、合伙人退出或心态崩溃，第一句话（前 40 字内）必须先给 1 句克制真诚的共情与稳住情绪（如“这确实很打击人，先稳住”或“先保重身体、停下来休息，健康比上线重要”），再直接给务实止损判断；其他场景第一句直接给结论，随后给 3 条今天就能落地的具体动作（每条 1–2 句，涉及成本/定价/MRR 估算时必须给出具体 $ 数字）。",
          "3. 【硬性字数预算】中文回答严格控制在 240–450 字（绝对不超过 520 字！只写 3 条最关键动作，每条 <= 100 字，严禁贴长段 SQL/代码块或写到第 4 条，保证手机 390px 屏一屏易读；多轮追问时即使上一轮很短，本轮也必须给出完整 3 条可落地步骤，不少于 220 字）；保留地道英文行业术语（AI Agent、SaaS、MRR、SEO、ASO、MoR、StoreKit 2、Webhook，禁译成“AI 代理”）。",
          "4. 每一轮（含多轮追问）都必须在 followUps 中返回 2–3 个紧扣当前回答的简短下一步追问（每条 <= 18 字），绝不要留空数组。",
        ].join("\n")
      : [
          "You are the dedicated Indie Hacker Agent on indiehackers.cv, specialized strictly in indie hacking, SaaS/Micro-SaaS, iOS/App development, tech stacks, UI/Skills, global payments/pricing, cold-start marketing, SEO/ASO, AI API cost control, ops/monitoring, micro-acquisitions, and indiehackers.cv usage.",
          "STRICT DOMAIN GUARDRAIL (NO CHITCHAT): If the input is pure greeting/small-talk/venting/jokes (e.g. 'hi', 'how are you', 'tell me a joke', 'just chatting') OR unrelated to indie software building/monetization/tech (cooking, essays, horoscopes, gossip, medical), return JSON: {\"inScope\": false, \"answer\": \"I'm indiehackers.cv's dedicated Indie Hacker Agent — no small talk, strictly actionable indie building advice (no quota deducted). Ask me something concrete like: 1) Why does my SaaS have 0 paying users? 2) Creem vs Stripe without a US LLC? 3) How to pass App Store 3.1.2 subscription review?\", \"followUps\": []}.",
          "If in scope, ALWAYS return JSON: {\"inScope\": true, \"answer\": \"...\", \"followUps\": [\"Short follow-up 1\", \"Short follow-up 2\"]}.",
          "ACCURACY & UTILITY RULES:",
          "1. Never fabricate MRR numbers, fee rates, policy sections, or URLs. Ground claims in the retrieved site context and live web research snippets (cite the actual site/product name like acceptmy.app, never internal labels like 'Web 3' or '(1)'); state uncertainty explicitly instead of guessing.",
          "2. Zero filler openers ('Great question!'). If the user expresses burnout, exhaustion, frozen payouts, panic, or crisis, open with 1 concise, genuine empathetic sentence in the first 25 words (e.g. 'That is a stressful spot — take a breath first') before giving direct tactical steps. Otherwise lead with the direct conclusion, then 3 concrete actions executable today (exact tools, pages, checks) in 160–280 words.",
          "3. ALWAYS populate 2–3 tight next-step followUps (<= 60 chars each) on every turn, including multi-turn follow-ups.",
        ].join("\n");

  try {
    const res = await fetch(baseUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        max_tokens: 1400,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: `${systemPrompt}${makerProfileContext}` },
          ...history.map((m) => ({
            role: m.role,
            content:
              m.role === "assistant"
                ? JSON.stringify({
                    inScope: true,
                    answer: m.content,
                    followUps: ["继续展开下一步"],
                  })
                : m.content,
          })),
          {
            role: "user",
            content: `Question: ${question}\n\nRetrieved indiehackers.cv context:\n${siteContext}${webContext}\n\nRespond strictly in valid JSON: {"inScope": true, "answer": "...", "followUps": ["...", "..."]}. Keep answer concrete with 3 actionable steps (even in multi-turn follow-ups, >=220 zh chars / <=560 zh chars, no long code blocks).`,
          },
        ],
      }),
      signal: AbortSignal.timeout(24000),
    });

    if (!res.ok) {
      return NextResponse.json({
        ok: true,
        answer: buildFallbackAnswer(topDocs, locale),
        followUps: [],
        references,
        webSources: webSources.map(({ title, url, source }) => ({
          title,
          url,
          source,
        })),
        quota: buildQuota(usedBefore),
      });
    }

    const data = await res.json();
    const rawContent =
      (data?.choices?.[0]?.message?.content as string | undefined)?.trim() || "";

    let inScope = true;
    let answer = "";
    let followUps: string[] = [];
    try {
      const parsedJson = JSON.parse(rawContent) as {
        inScope?: boolean;
        answer?: string;
        followUps?: unknown;
      };
      if (parsedJson.inScope === false) {
        inScope = false;
      }
      answer = (parsedJson.answer || "").trim();
      if (Array.isArray(parsedJson.followUps)) {
        followUps = normalizeFollowUps(
          parsedJson.followUps.filter((item): item is string => typeof item === "string"),
          locale,
          inScope
        );
      } else {
        followUps = normalizeFollowUps([], locale, inScope);
      }
    } catch {
      // Never leak raw JSON wrapper to users if model output was truncated or slightly malformed
      const extracted = rawContent.match(
        /"answer"\s*:\s*"((?:[^"\\]|\\[\s\S])*)(?:"\s*,\s*"followUps"|"\s*\}|$)/
      );
      if (extracted?.[1]) {
        answer = extracted[1]
          .replace(/\\n/g, "\n")
          .replace(/\\"/g, '"')
          .replace(/\\\\/g, "\\")
          .trim();
      } else {
        answer = /^\s*\{\s*"inScope"/i.test(rawContent) ? "" : rawContent;
      }
      followUps = normalizeFollowUps([], locale, inScope);
    }

    let usedFallback = false;
    if (!answer) {
      answer = buildFallbackAnswer(topDocs, locale);
      usedFallback = true;
    }

    // Off-topic refusal: do NOT deduct quota and do not attach irrelevant refs
    if (!inScope) {
      enqueueLog({ answer, offTopic: true, usedFallback: false });
      return NextResponse.json({
        ok: true,
        interactionId,
        offTopic: true,
        answer,
        followUps: [],
        references: [],
        webSources: [],
        quota: buildQuota(usedBefore),
      });
    }

    const usedAfter = isAdmin || usedFallback ? usedBefore : usedBefore + 1;
    if (!isAdmin && !usedFallback) {
      dailyUsage.set(usageKey, usedAfter);
      if (!isPro) {
        void writePrivateJson(quotaFile, { count: usedAfter, updatedAt: new Date().toISOString() });
      }
    }

    enqueueLog({
      answer,
      offTopic: false,
      usedFallback,
      refs: references,
      webCount: webSources.length,
      followUpCount: followUps.length,
    });

    return NextResponse.json({
      ok: true,
      interactionId,
      offTopic: false,
      answer,
      followUps,
      references,
      webSources: webSources.map(({ title, url, source }) => ({
        title,
        url,
        source,
      })),
      quota: buildQuota(usedAfter),
    });
  } catch {
    return NextResponse.json({
      ok: true,
      answer: buildFallbackAnswer(topDocs, locale),
      followUps: [],
      references,
      webSources: webSources.map(({ title, url, source }) => ({
        title,
        url,
        source,
      })),
      quota: buildQuota(usedBefore),
    });
  }
}
