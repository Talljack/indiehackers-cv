import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";
import { publishShipFeedPost } from "@/lib/ship-feed";

const DigestInputSchema = z.object({
  username: z.string().min(1).max(64),
  name: z.string().min(1).max(80),
  githubHandle: z.string().max(64).optional(),
  mrrCurrent: z.number().min(0).max(100_000_000).default(0),
  mrrPrevious: z.number().min(0).max(100_000_000).optional(),
  verifiedSource: z.string().max(40).default("public_reported"),
  shippedHighlight: z.string().max(400).optional(),
  telegramChatId: z.string().max(64).optional(),
  publishPublic: z.boolean().optional(),
});

interface GhEvent {
  type?: string;
  created_at?: string;
  repo?: { name?: string };
  payload?: {
    commits?: { message?: string }[];
    size?: number;
    release?: { tag_name?: string; name?: string };
  };
}

function getIsoWeekLabel(date = new Date()): string {
  const d = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  );
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(
    ((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7
  );
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

async function fetchWeeklyGithubActivity(githubHandle?: string) {
  if (!githubHandle || !/^[a-zA-Z0-9-]+$/.test(githubHandle)) {
    return { commitsCount: 0, activeRepos: [] as string[], commitTitles: [] as string[] };
  }

  const headers: HeadersInit = {
    Accept: "application/vnd.github+json",
    "User-Agent": "indiehackers-cv",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  try {
    const res = await fetch(
      `https://api.github.com/users/${encodeURIComponent(githubHandle)}/events/public?per_page=100`,
      { headers, cache: "no-store" }
    );
    if (!res.ok) {
      return { commitsCount: 0, activeRepos: [], commitTitles: [] };
    }
    const events = (await res.json()) as GhEvent[];
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

    let commitsCount = 0;
    const repoSet = new Set<string>();
    const commitTitles: string[] = [];

    for (const ev of events) {
      if (!ev.created_at) continue;
      if (new Date(ev.created_at).getTime() < sevenDaysAgo) continue;

      const shortRepo = ev.repo?.name?.split("/")[1] || ev.repo?.name || "";
      if (ev.type === "PushEvent") {
        const list = ev.payload?.commits ?? [];
        const count = ev.payload?.size || list.length || 1;
        commitsCount += count;
        if (shortRepo) repoSet.add(shortRepo);
        for (const c of list) {
          const firstLine = c.message?.split("\n")[0]?.trim();
          if (firstLine && commitTitles.length < 8) {
            commitTitles.push(`${shortRepo}: ${firstLine}`);
          }
        }
      } else if (ev.type === "ReleaseEvent" && ev.payload?.release?.tag_name) {
        if (shortRepo) repoSet.add(shortRepo);
        commitTitles.push(
          `Released ${shortRepo} ${ev.payload.release.tag_name}`
        );
      } else if (ev.type === "CreateEvent" && shortRepo) {
        repoSet.add(shortRepo);
      }
    }

    return {
      commitsCount,
      activeRepos: Array.from(repoSet).slice(0, 5),
      commitTitles: commitTitles.slice(0, 6),
    };
  } catch {
    return { commitsCount: 0, activeRepos: [], commitTitles: [] };
  }
}

function detectMilestones(
  mrrCurrent: number,
  mrrDelta: number,
  commitsCount: number
): string[] {
  const hits: string[] = [];
  if (mrrCurrent >= 1 && mrrCurrent - mrrDelta < 1) {
    hits.push("First Internet Dollar ($1+)");
  }
  for (const gate of [100, 500, 1000, 5000, 10000]) {
    if (mrrCurrent >= gate && mrrCurrent - mrrDelta < gate) {
      hits.push(`Crossed $${gate.toLocaleString()}/mo MRR`);
    }
  }
  if (commitsCount >= 20) {
    hits.push(`${commitsCount} Commits Shipped This Week`);
  } else if (commitsCount >= 5) {
    hits.push(`Consistent Weekly Shipper (${commitsCount} commits)`);
  }
  if (mrrDelta > 0) {
    hits.push(`+$${mrrDelta.toLocaleString()} Weekly MRR Growth`);
  }
  return hits.slice(0, 4);
}

function buildFallbackPosts(args: {
  name: string;
  username: string;
  weekLabel: string;
  commitsCount: number;
  activeRepos: string[];
  mrrCurrent: number;
  mrrDelta: number;
  highlight?: string;
  milestones: string[];
}) {
  const cvUrl = `https://indiehackers.cv/${args.username}`;
  const repoLine =
    args.activeRepos.length > 0
      ? args.activeRepos.join(", ")
      : "my indie product";
  const mrrLine =
    args.mrrDelta > 0
      ? `$${args.mrrCurrent.toLocaleString()}/mo (+$${args.mrrDelta.toLocaleString()} this week)`
      : `$${args.mrrCurrent.toLocaleString()}/mo`;

  const postX = [
    `Friday Build-in-Public Report (${args.weekLabel}) 🧵`,
    "",
    `• MRR: ${mrrLine}`,
    `• Shipped: ${args.commitsCount} commits across ${repoLine}`,
    args.highlight ? `• Highlight: ${args.highlight}` : null,
    args.milestones.length > 0
      ? `• Milestones: ${args.milestones.join(" · ")}`
      : null,
    "",
    `Full verified proof-of-work CV → ${cvUrl}`,
    `#buildinpublic #indiehackers`,
  ]
    .filter((v) => v !== null)
    .join("\n");

  const postV2ex = [
    `【独立开发周报 ${args.weekLabel}】本周推送 ${args.commitsCount} 次提交，当前 MRR $${args.mrrCurrent.toLocaleString()}/月`,
    "",
    `大家好，我是 ${args.name}，按例发一下这周的真实进展复盘：`,
    `1. 研发交付：本周在 ${repoLine} 合计提交 ${args.commitsCount} 次代码${args.highlight ? `，核心完成了：${args.highlight}` : ""}。`,
    `2. 收入与数据：当前月经常性收入 $${args.mrrCurrent.toLocaleString()}/mo${args.mrrDelta > 0 ? `（本周净增 +$${args.mrrDelta.toLocaleString()}）` : ""}。`,
    `3. 下周计划：继续打磨冷启动转化与留存，少加花哨功能、多和付费用户聊。`,
    "",
    `完整履历与实时数据卡片：${cvUrl} ，欢迎交流拍砖！`,
  ].join("\n");

  const postJike = [
    `周五交作业啦 ✨（${args.weekLabel} 独立开发战报）`,
    "",
    `📊 当前 MRR：$${args.mrrCurrent.toLocaleString()}/月${args.mrrDelta > 0 ? `（本周 +$${args.mrrDelta.toLocaleString()}）` : ""}`,
    `💻 本周提交：${args.commitsCount} commits（${repoLine}）`,
    args.highlight ? `🚀 本周最爽进展：${args.highlight}` : `🚀 持续迭代中，不求一口吃成胖子，先做到每周稳定交付。`,
    "",
    `把我的实时 Proof-of-Work 主页放这儿：${cvUrl}`,
    `#独立开发者 #BuildInPublic #出海`,
  ].join("\n");

  return { postX, postV2ex, postJike };
}

async function generateWithDeepSeek(args: {
  name: string;
  username: string;
  weekLabel: string;
  commitsCount: number;
  activeRepos: string[];
  commitTitles: string[];
  mrrCurrent: number;
  mrrDelta: number;
  highlight?: string;
  milestones: string[];
}) {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    return {
      ...buildFallbackPosts(args),
      provider: "template" as const,
    };
  }

  try {
    const prompt = `You are a sharp ghostwriter for indie hackers writing Friday Build-in-Public updates.
Return STRICT JSON with keys: "postX", "postV2ex", "postJike".
- postX: Punchy English X/Twitter Friday shipping thread starter (under 270 chars, concrete numbers, 0 corporate fluff, include https://indiehackers.cv/${args.username} and #buildinpublic).
- postV2ex: Authentic Chinese V2EX indie developer weekly post (structured, humble, honest engineering + revenue recap, 120-200 Chinese chars, include https://indiehackers.cv/${args.username}).
- postJike: Warm, grounded Chinese Jike/Xiaohongshu Friday check-in post with scannable bullet points (100-170 Chinese chars, include https://indiehackers.cv/${args.username}).

Real data for ${args.name} (${args.weekLabel}):
- MRR: $${args.mrrCurrent}/mo (Weekly delta: ${args.mrrDelta >= 0 ? "+" : ""}$${args.mrrDelta})
- GitHub commits past 7 days: ${args.commitsCount}
- Active repos: ${args.activeRepos.join(", ") || "N/A"}
- Recent commit headlines: ${args.commitTitles.join(" | ") || "N/A"}
- Maker highlight: ${args.highlight || "N/A"}
- Milestones triggered: ${args.milestones.join(", ") || "None"}`;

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
        messages: [{ role: "user", content: prompt }],
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      return { ...buildFallbackPosts(args), provider: "template" as const };
    }

    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const raw = data.choices?.[0]?.message?.content;
    if (!raw) {
      return { ...buildFallbackPosts(args), provider: "template" as const };
    }
    const parsed = JSON.parse(raw) as {
      postX?: string;
      postV2ex?: string;
      postJike?: string;
    };
    const fallback = buildFallbackPosts(args);
    return {
      postX: parsed.postX?.trim() || fallback.postX,
      postV2ex: parsed.postV2ex?.trim() || fallback.postV2ex,
      postJike: parsed.postJike?.trim() || fallback.postJike,
      provider: "deepseek" as const,
    };
  } catch {
    return { ...buildFallbackPosts(args), provider: "template" as const };
  }
}

async function sendTelegramDigest(
  chatId: string,
  text: string
): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || !chatId.trim()) return false;
  try {
    const res = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId.trim(),
          text,
          disable_web_page_preview: false,
        }),
        signal: AbortSignal.timeout(8000),
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}

export async function GET() {
  try {
    const supabase = await createServerSupabase();
    if (!supabase) {
      return NextResponse.json({ digests: [] });
    }
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      return NextResponse.json({ digests: [] });
    }
    const { data, error } = await supabase
      .from("weekly_digests")
      .select("*")
      .eq("user_id", userData.user.id)
      .order("created_at", { ascending: false })
      .limit(12);

    if (error) {
      return NextResponse.json({ digests: [], error: error.message });
    }
    return NextResponse.json({ digests: data ?? [] });
  } catch {
    return NextResponse.json({ digests: [] });
  }
}

export async function POST(request: Request) {
  try {
    const parsed = DigestInputSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid weekly digest request." },
        { status: 400 }
      );
    }

    const d = parsed.data;

    // Require either internal CRON_SECRET bearer token or a signed-in user
    const cronSecret = process.env.CRON_SECRET?.trim();
    const authHeader = request.headers.get("authorization");
    const isCronAuthorized = Boolean(
      cronSecret && authHeader === `Bearer ${cronSecret}`
    );

    // Enforce Pro entitlement on signed-in free users (1 free trial digest; unlimited + Telegram auto-push for Pro/Lifetime)
    let isProUser = isCronAuthorized;
    let signedInUserId: string | null = null;
    const supabase = await createServerSupabase();
    if (!isCronAuthorized) {
      if (!supabase) {
        return NextResponse.json(
          { error: "Please sign in to generate your weekly digest.", code: "AUTH_REQUIRED" },
          { status: 401 }
        );
      }
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        return NextResponse.json(
          { error: "Please sign in to generate your weekly digest.", code: "AUTH_REQUIRED" },
          { status: 401 }
        );
      }
      signedInUserId = userData.user.id;
      const { data: prof } = await supabase
        .from("profiles")
        .select("username, name, plan, total_mrr, revenue_source")
        .eq("user_id", userData.user.id)
        .maybeSingle();

      const plan = prof?.plan ?? "free";
      isProUser = plan === "pro" || plan === "lifetime";

      // Security: always bind public digest & ship-feed to the authenticated user's own DB profile
      if (prof?.username) {
        d.username = prof.username;
      }
      if (prof?.name) {
        d.name = prof.name;
      }
      if (typeof prof?.total_mrr === "number") {
        d.mrrCurrent = prof.total_mrr;
      }
      d.verifiedSource =
        (prof?.revenue_source as typeof d.verifiedSource) || "public_reported";

      const currentWeek = getIsoWeekLabel();
      if (!isProUser) {
        const { count } = await supabase
          .from("weekly_digests")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userData.user.id)
          .eq("week_label", currentWeek);

        if ((count ?? 0) >= 1) {
          return NextResponse.json(
            {
              error:
                "Free tier includes 1 basic Friday Digest per week. Upgrade to Pro ($5/mo or $29/yr) for unlimited regenerations, AI deep copy & Telegram auto-push.",
              requiresPro: true,
            },
            { status: 402 }
          );
        }
      }
    }

    const weekLabel = getIsoWeekLabel();
    const gh = await fetchWeeklyGithubActivity(d.githubHandle);
    const mrrDelta =
      typeof d.mrrPrevious === "number"
        ? d.mrrCurrent - d.mrrPrevious
        : 0;
    const milestones = detectMilestones(d.mrrCurrent, mrrDelta, gh.commitsCount);

    const postInput = {
      name: d.name,
      username: d.username,
      weekLabel,
      commitsCount: gh.commitsCount,
      activeRepos: gh.activeRepos,
      commitTitles: gh.commitTitles,
      mrrCurrent: d.mrrCurrent,
      mrrDelta,
      highlight: d.shippedHighlight,
      milestones,
    };
    const posts = isProUser
      ? await generateWithDeepSeek(postInput)
      : { ...buildFallbackPosts(postInput), provider: "template" as const };

    const record = {
      profile_username: d.username.toLowerCase(),
      week_label: weekLabel,
      commits_count: gh.commitsCount,
      active_repos: gh.activeRepos,
      mrr_current: d.mrrCurrent,
      mrr_delta: mrrDelta,
      verified_source: d.verifiedSource,
      milestones_hit: milestones,
      post_x: posts.postX,
      post_v2ex: posts.postV2ex,
      post_jike: posts.postJike,
    };

    let savedId: string | null = null;
    if (supabase && signedInUserId) {
      const { data: inserted } = await supabase
        .from("weekly_digests")
        .insert({
          user_id: signedInUserId,
          ...record,
        })
        .select("id")
        .single();
      savedId = inserted?.id ?? null;
    }

    let telegramSent = false;
    if (d.telegramChatId && isProUser) {
      const tgMsg = `🚀 indiehackers.cv Friday Report (${weekLabel})\nMRR: $${d.mrrCurrent.toLocaleString()}/mo | Commits: ${gh.commitsCount}\n\n--- X ---\n${posts.postX}\n\n--- 即刻 ---\n${posts.postJike}`;
      telegramSent = await sendTelegramDigest(d.telegramChatId, tgMsg);
    }

    let streakWeeks = 0;
    if (d.publishPublic !== false) {
      const published = await publishShipFeedPost({
        username: d.username,
        name: d.name,
        weekLabel,
        mrrCurrent: d.mrrCurrent,
        mrrDelta,
        commitsCount: gh.commitsCount,
        activeRepos: gh.activeRepos,
        verified: d.verifiedSource !== "public_reported",
        highlight:
          d.shippedHighlight ||
          milestones[0] ||
          `Shipped ${gh.commitsCount} commits this week`,
        postX: posts.postX,
      });
      streakWeeks = published.streakWeeks;
    }

    const posterParams = new URLSearchParams({
      name: d.name,
      username: d.username,
      week: weekLabel,
      mrr: String(d.mrrCurrent),
      delta: String(mrrDelta),
      commits: String(gh.commitsCount),
      repos: gh.activeRepos.slice(0, 3).join(","),
      verified: String(d.verifiedSource !== "public_reported"),
      highlight: d.shippedHighlight || milestones[0] || "Shipping every week in public",
      ...(streakWeeks > 0 ? { streak: String(streakWeeks) } : {}),
    });

    return NextResponse.json({
      ok: true,
      id: savedId || `digest-${Date.now()}`,
      provider: posts.provider,
      telegramSent,
      streakWeeks,
      commitTitles: gh.commitTitles,
      digest: {
        ...record,
        created_at: new Date().toISOString(),
      },
      posters: {
        landscape: `/api/og/digest?ratio=16:9&${posterParams.toString()}`,
        portrait: `/api/og/digest?ratio=3:4&${posterParams.toString()}`,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to generate weekly digest right now." },
      { status: 500 }
    );
  }
}
