import { NextRequest, NextResponse } from "next/server";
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
import { isAdminEmail } from "@/lib/admin";
import { requireSignedInUser } from "@/lib/auth-guard";
import { getMergedStories } from "@/lib/stories";
import { getViewerPlan } from "@/lib/stories";
import { formatMrr } from "@/lib/utils";

const FREE_DAILY_LIMIT = 10;
const PRO_DAILY_SOFT_LIMIT = 100;

const requestSchema = z.object({
  question: z.string().trim().min(2).max(400),
  locale: z.enum(["zh", "en"]).optional().default("zh"),
});

interface RagDoc {
  id: string;
  kind: "story" | "maker" | "toolkit" | "channel" | "payment" | "playbook" | "roadmap";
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

const dailyUsage = new Map<string, number>();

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

  // Latin words / numbers / tech terms (e.g. next.js, $5k, ios, stripe)
  const latinMatches = lower.match(/[a-z0-9][a-z0-9.+$-]{1,}/g) || [];
  for (const w of latinMatches) {
    tokens.add(w);
  }

  // Chinese sequences: add whole phrase + 2-char bigrams for reliable matching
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
  let score = 0;
  const q = rawQuery.toLowerCase().trim();
  if (q.length >= 2 && hay.includes(q)) {
    score += 12;
  }
  for (const t of tokens) {
    if (hay.includes(t)) {
      score += t.length >= 3 ? 3 : 1.5;
    }
  }
  return score;
}

async function buildKnowledgeBase(locale: "zh" | "en"): Promise<RagDoc[]> {
  const docs: RagDoc[] = [];
  const stories = await getMergedStories();

  for (const entry of stories) {
    const { maker, story } = entry;
    const headline = locale === "zh" ? story.headline.zh : story.headline.en;
    const summary = locale === "zh" ? story.summary.zh : story.summary.en;
    const firstDollar =
      locale === "zh" ? story.howFirstDollar.zh : story.howFirstDollar.en;
    const productNames = maker.products.map((p) => p.name).join(", ");
    const mrrLabel = maker.totalMrr > 0 ? `${formatMrr(maker.totalMrr)}/mo` : "Trending";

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
    const mrrLabel = maker.totalMrr > 0 ? `${formatMrr(maker.totalMrr)}/mo` : "Builder";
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

  for (const stage of ROADMAP_STAGES) {
    const taskLines = stage.tasks
      .map((t) => (locale === "zh" ? t.title.zh : t.title.en))
      .join(" / ");
    docs.push({
      id: `roadmap:${stage.id}`,
      kind: "roadmap",
      title: `${stage.level} ${locale === "zh" ? stage.title.zh : stage.title.en}`,
      badge: locale === "zh" ? "路线图" : "Roadmap",
      href: "/launch",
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
      snippet: `[Roadmap ${stage.level} | /launch] ${locale === "zh" ? stage.title.zh : stage.title.en}. Pitfall: ${locale === "zh" ? stage.pitfall.zh : stage.pitfall.en}. Key tasks: ${taskLines}`,
    });
  }

  for (const ch of CHANNEL_PLAYBOOK) {
    docs.push({
      id: `channel:${ch.id}`,
      kind: "channel",
      title: ch.name,
      badge: ch.region === "cn" ? (locale === "zh" ? "中文渠道" : "CN Channel") : (locale === "zh" ? "出海渠道" : "Global Channel"),
      href: "/launch",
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
      snippet: `[Channel: ${ch.name} | /launch] Best for: ${locale === "zh" ? ch.bestFor.zh : ch.bestFor.en}. Playbook: ${locale === "zh" ? ch.playbook.zh : ch.playbook.en}. Avoid: ${locale === "zh" ? ch.avoid.zh : ch.avoid.en}`,
    });
  }

  for (const pay of PAYMENT_COMPARISON) {
    docs.push({
      id: `payment:${pay.provider}`,
      kind: "payment",
      title: pay.provider,
      badge: locale === "zh" ? "收款方案" : "Payments",
      href: "/launch",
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
      snippet: `[Payment: ${pay.provider} | /launch] MoR: ${locale === "zh" ? pay.mor.zh : pay.mor.en}. Entity: ${locale === "zh" ? pay.entityNeeded.zh : pay.entityNeeded.en}. Fees: ${pay.fees}. Best for: ${locale === "zh" ? pay.bestFor.zh : pay.bestFor.en}`,
    });
  }

  for (const tool of TOOLKIT_ITEMS) {
    docs.push({
      id: `tool:${tool.id}`,
      kind: "toolkit",
      title: tool.name,
      badge: locale === "zh" ? tool.badge.zh : tool.badge.en,
      href: "/launch",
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
      snippet: `[Tool: ${tool.name} (${tool.category}) | /launch] Free tier: ${locale === "zh" ? tool.freeTier.zh : tool.freeTier.en}. Summary: ${locale === "zh" ? tool.summary.zh : tool.summary.en}. When to use: ${locale === "zh" ? tool.whenToUse.zh : tool.whenToUse.en}`,
    });
  }

  for (let i = 0; i < AI_COST_RULES.length; i++) {
    const r = AI_COST_RULES[i];
    docs.push({
      id: `aicost:${i}`,
      kind: "playbook",
      title: locale === "zh" ? r.title.zh : r.title.en,
      badge: locale === "zh" ? "AI 控本" : "AI Cost",
      href: "/launch",
      searchText: [
        r.title.en,
        r.title.zh,
        r.detail.en,
        r.detail.zh,
        "ai api 成本 控本 token 配额 限流 定价 cost margin",
      ]
        .join(" ")
        .toLowerCase(),
      snippet: `[AI Cost Rule | /launch] ${locale === "zh" ? r.title.zh : r.title.en}: ${locale === "zh" ? r.detail.zh : r.detail.en}`,
    });
  }

  for (let i = 0; i < IOS_INDIE_PLAYBOOK.length; i++) {
    const r = IOS_INDIE_PLAYBOOK[i];
    docs.push({
      id: `ios:${i}`,
      kind: "playbook",
      title: locale === "zh" ? r.title.zh : r.title.en,
      badge: "iOS",
      href: "/launch",
      searchText: [
        r.title.en,
        r.title.zh,
        r.detail.en,
        r.detail.zh,
        "ios app store swiftui storekit aso paywall 订阅 提审 苹果",
      ]
        .join(" ")
        .toLowerCase(),
      snippet: `[iOS Playbook | /launch] ${locale === "zh" ? r.title.zh : r.title.en}: ${locale === "zh" ? r.detail.zh : r.detail.en}`,
    });
  }

  for (let i = 0; i < RISK_OPS_PLAYBOOK.length; i++) {
    const r = RISK_OPS_PLAYBOOK[i];
    docs.push({
      id: `risk:${i}`,
      kind: "playbook",
      title: locale === "zh" ? r.title.zh : r.title.en,
      badge: locale === "zh" ? "风控运维" : "Ops & Risk",
      href: "/launch",
      searchText: [
        r.title.en,
        r.title.zh,
        r.detail.en,
        r.detail.zh,
        "风控 运维 监控 拒付 封号 羊毛党 密钥 税务 sentry uptime stripe",
      ]
        .join(" ")
        .toLowerCase(),
      snippet: `[Ops & Risk | /launch] ${locale === "zh" ? r.title.zh : r.title.en}: ${locale === "zh" ? r.detail.zh : r.detail.en}`,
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
    // Fallback to a balanced starter set of stories + toolkit
    return [
      ...docs.filter((d) => d.kind === "story").slice(0, 3),
      ...docs.filter((d) => d.kind === "roadmap").slice(0, 2),
      ...docs.filter((d) => d.kind === "payment").slice(0, 2),
    ];
  }

  // Keep top 8 while ensuring stories don't crowd out toolkit playbooks (or vice versa)
  const picked: RagDoc[] = [];
  const counts: Record<string, number> = {};
  for (const item of positive) {
    const bucket = item.doc.kind === "story" || item.doc.kind === "maker" ? "case" : "guide";
    const limit = bucket === "case" ? 4 : 5;
    if ((counts[bucket] || 0) >= limit) continue;
    picked.push(item.doc);
    counts[bucket] = (counts[bucket] || 0) + 1;
    if (picked.length >= 8) break;
  }
  return picked;
}

function buildFallbackAnswer(
  docs: RagDoc[],
  locale: "zh" | "en"
): string {
  const lines = docs.slice(0, 4).map((d, idx) => `${idx + 1}. ${d.title} (${d.badge}) — ${d.href}`);
  if (locale === "zh") {
    return `AI 模型暂时繁忙，已先为你从 indiehackers.cv 站内知识库匹配到最相关的实战资料：\n\n${lines.join("\n")}\n\n你可以直接点击下方站内链接查看完整拆解与工具箱方案。`;
  }
  return `The AI model is temporarily busy. Here are the most relevant resources matched directly from indiehackers.cv:\n\n${lines.join("\n")}\n\nClick any reference link below to jump straight into the full breakdown.`;
}

export async function POST(req: NextRequest) {
  const auth = await requireSignedInUser(
    "Please sign in to ask the Indie Hacker Agent."
  );
  if (!auth.ok) return auth.response;

  const parsed = requestSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please enter a question between 2 and 400 characters." },
      { status: 400 }
    );
  }

  const { question, locale } = parsed.data;

  // Check Pro / Lifetime / Admin status for unlimited quota
  const [plan, isAdmin] = await Promise.all([
    getViewerPlan(),
    Promise.resolve(isAdminEmail(auth.email)),
  ]);
  const isPro = plan === "pro" || plan === "lifetime" || isAdmin;

  const today = getUtcDayKey();
  pruneStaleUsage(today);
  const usageKey = `${auth.userId}:${today}`;
  const usedBefore = dailyUsage.get(usageKey) || 0;

  if (!isPro && usedBefore >= FREE_DAILY_LIMIT) {
    return NextResponse.json(
      {
        error:
          locale === "zh"
            ? `今日免费提问次数（${FREE_DAILY_LIMIT}/${FREE_DAILY_LIMIT}）已用完，升级 Pro 即可解锁无限次站内独立开发 Agent 问答。`
            : `You have used all ${FREE_DAILY_LIMIT}/${FREE_DAILY_LIMIT} free daily Agent queries. Upgrade to Pro for unlimited access.`,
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

  // Retrieve grounded site context
  const kb = await buildKnowledgeBase(locale);
  const topDocs = selectTopDocs(kb, question);

  const references: AgentReference[] = [];
  const seenHrefTitle = new Set<string>();
  for (const doc of topDocs) {
    const key = `${doc.href}::${doc.title}`;
    if (seenHrefTitle.has(key)) continue;
    seenHrefTitle.add(key);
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
      references,
      quota: {
        used: usedBefore,
        limit: isPro ? null : FREE_DAILY_LIMIT,
        remaining: isPro ? null : Math.max(0, FREE_DAILY_LIMIT - usedBefore),
        isPro,
      },
    });
  }

  const useDeepSeek = Boolean(process.env.DEEPSEEK_API_KEY);
  const baseUrl = useDeepSeek
    ? "https://api.deepseek.com/v1/chat/completions"
    : "https://api.openai.com/v1/chat/completions";
  const model = useDeepSeek ? "deepseek-chat" : "gpt-4o-mini";

  const contextBlock = topDocs.map((d, i) => `(${i + 1}) ${d.snippet}`).join("\n");

  const systemPrompt =
    locale === "zh"
      ? [
          "你是 indiehackers.cv 站内的「独立开发实战 Agent」，风格像经验丰富的独立开发者导师（直白、数据驱动、零废话、重分发与变现）。",
          "请严格优先基于下方提供的站内真实案例与工具箱资料回答问题，明确点出具体项目/工具名称、收入区间或关键打法，并给出 3-4 条可立刻执行的行动建议。",
          "回答控制在 220-380 字以内，使用清晰的短段落或数字列表（不要用冗长开场白）。",
        ].join("\n")
      : [
          "You are the Indie Hacker Agent built into indiehackers.cv — a sharp, pragmatic solo-founder mentor focused on distribution, pricing, shipping, and real revenue.",
          "Ground your answer in the site's retrieved founder stories, MRR benchmarks, and Indie Toolkit playbooks below. Cite specific projects/tools and give 3-4 concrete, immediately actionable steps.",
          "Keep the answer crisp (150-260 words) with short bullet points and zero fluff.",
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
        temperature: 0.35,
        max_tokens: 700,
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: `Question: ${question}\n\nRetrieved indiehackers.cv context:\n${contextBlock}`,
          },
        ],
      }),
      signal: AbortSignal.timeout(22000),
    });

    if (!res.ok) {
      return NextResponse.json({
        ok: true,
        answer: buildFallbackAnswer(topDocs, locale),
        references,
        quota: {
          used: usedBefore,
          limit: isPro ? null : FREE_DAILY_LIMIT,
          remaining: isPro ? null : Math.max(0, FREE_DAILY_LIMIT - usedBefore),
          isPro,
        },
      });
    }

    const data = await res.json();
    const answer =
      (data?.choices?.[0]?.message?.content as string | undefined)?.trim() ||
      buildFallbackAnswer(topDocs, locale);

    const usedAfter = isAdmin ? usedBefore : usedBefore + 1;
    if (!isAdmin) {
      dailyUsage.set(usageKey, usedAfter);
    }

    return NextResponse.json({
      ok: true,
      answer,
      references,
      quota: {
        used: usedAfter,
        limit: isPro ? null : FREE_DAILY_LIMIT,
        remaining: isPro ? null : Math.max(0, FREE_DAILY_LIMIT - usedAfter),
        isPro,
      },
    });
  } catch {
    return NextResponse.json({
      ok: true,
      answer: buildFallbackAnswer(topDocs, locale),
      references,
      quota: {
        used: usedBefore,
        limit: isPro ? null : FREE_DAILY_LIMIT,
        remaining: isPro ? null : Math.max(0, FREE_DAILY_LIMIT - usedBefore),
        isPro,
      },
    });
  }
}
