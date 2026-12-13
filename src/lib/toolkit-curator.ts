import {
  TOOLKIT_ITEMS,
  type ToolkitCategory,
  type ToolkitItem,
} from "@/data/indie-toolkit";
import { getServiceSupabase } from "@/lib/billing";
import { readPrivateJson, writePrivateJson } from "@/lib/app-store";

export interface LiveToolkitItem extends ToolkitItem {
  isAiCurated?: boolean;
  addedAt?: string;
  lastCheckedAt?: string;
  lastPushedAt?: string;
  failCount?: number;
  stars?: number;
  source?: string;
}

interface StoredToolkitPayload {
  updatedAt: string;
  items: LiveToolkitItem[];
}

const BUCKET = "toolkit";
const FILE_PATH = "curated-toolkit.json";
const CLICKS_FILE = "toolkit-clicks.json";

export async function getToolkitClickMap(): Promise<Record<string, number>> {
  const raw = await readPrivateJson<Record<string, number>>(CLICKS_FILE, {});
  return raw && typeof raw === "object" ? raw : {};
}

export async function incrementToolkitClick(id: string): Promise<number> {
  const clicks = await getToolkitClickMap();
  const nextCount = (Number(clicks[id]) || 0) + 1;
  clicks[id] = nextCount;
  await writePrivateJson(CLICKS_FILE, clicks);
  return nextCount;
}
const VALID_CATEGORIES = new Set<ToolkitCategory>([
  "skills",
  "design",
  "ai_cost",
  "ios",
  "global",
  "ops_risk",
]);

function normalizeUrl(raw: string): string {
  try {
    const u = new URL(raw.trim());
    return `${u.hostname.replace(/^www\./i, "").toLowerCase()}${u.pathname.replace(/\/$/, "").toLowerCase()}`;
  } catch {
    return raw.trim().toLowerCase();
  }
}

export async function getLiveCuratedToolkitItems(): Promise<StoredToolkitPayload> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) {
    return { updatedAt: "", items: [] };
  }

  try {
    const publicUrl = `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/${BUCKET}/${FILE_PATH}`;
    const res = await fetch(publicUrl, { next: { revalidate: 30 } });
    if (!res.ok) return { updatedAt: "", items: [] };
    const data = (await res.json()) as Partial<StoredToolkitPayload>;
    if (!Array.isArray(data.items)) return { updatedAt: "", items: [] };
    return {
      updatedAt: typeof data.updatedAt === "string" ? data.updatedAt : "",
      items: data.items,
    };
  } catch {
    return { updatedAt: "", items: [] };
  }
}

async function saveCuratedToolkitItems(
  payload: StoredToolkitPayload
): Promise<boolean> {
  const admin = getServiceSupabase();
  if (!admin) return false;

  try {
    // Ensure public bucket exists (idempotent)
    await admin.storage.createBucket(BUCKET, {
      public: true,
      fileSizeLimit: 1024 * 1024,
      allowedMimeTypes: ["application/json"],
    });
  } catch {
    // bucket likely already exists
  }

  const body = JSON.stringify(payload, null, 2);
  const { error } = await admin.storage
    .from(BUCKET)
    .upload(FILE_PATH, new Blob([body], { type: "application/json" }), {
      upsert: true,
      contentType: "application/json",
      cacheControl: "300",
    });

  return !error;
}

interface RawCandidate {
  name: string;
  url: string;
  description: string;
  stars?: number;
  source: string;
  hintCategory: ToolkitCategory;
}

const ENTERPRISE_ORG_RE =
  /github\.com\/(ibm|intuit|salesforce|oracle|sap|slackapi|aws|microsoft|google|google-cloud|azure|meta|facebook)\//i;
const AWESOME_OR_NOISE_RE =
  /\b(awesome[- ]|leetcode|interview[- ]prep|dotfiles|minecraft|solana|memecoin|crack|bypass|blackhat|tutorial|todo[- ]app)\b/i;

async function fetchToolkitCandidates(): Promise<RawCandidate[]> {
  const candidates: RawCandidate[] = [];

  // Rotate query topics by day-of-year so runs stay fresh and diverse
  const dayIndex = Math.floor(Date.now() / (1000 * 60 * 60 * 24));
  const ghQueries: { q: string; cat: ToolkitCategory }[] = [
    { q: "claude code skill OR agent-skills stars:>350", cat: "skills" },
    { q: "mcp server developer tool stars:>500", cat: "skills" },
    { q: "shadcn ui components react tailwind stars:>600", cat: "design" },
    { q: "swiftui ios indie app library OR paywall stars:>350", cat: "ios" },
    { q: "llm cost router OR ai gateway open source stars:>500", cat: "ai_cost" },
    { q: "nextjs saas boilerplate stripe OR monitoring stars:>500", cat: "global" },
  ];

  // Pick 3 queries per run (always include skills/mcp + 2 rotating categories)
  const selectedQueries = [
    ghQueries[dayIndex % 2],
    ghQueries[2 + (dayIndex % 2)],
    ghQueries[4 + (dayIndex % 2)],
  ];

  const ghPromises = selectedQueries.map(async ({ q, cat }) => {
    try {
      const res = await fetch(
        `https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&sort=updated&order=desc&per_page=6`,
        {
          headers: {
            Accept: "application/vnd.github+json",
            "User-Agent": "indiehackers-cv-toolkit-curator",
          },
          signal: AbortSignal.timeout(6000),
        }
      );
      if (!res.ok) return [];
      const data = await res.json();
      const items = Array.isArray(data?.items) ? data.items : [];
      return items
        .filter(
          (r: { full_name?: string; html_url?: string; description?: string; archived?: boolean; stargazers_count?: number }) =>
            r.html_url &&
            r.description &&
            !r.archived &&
            !ENTERPRISE_ORG_RE.test(r.html_url) &&
            !AWESOME_OR_NOISE_RE.test(`${r.full_name || ""} ${r.html_url} ${r.description}`) &&
            (r.stargazers_count ?? 0) >= 350
        )
        .map(
          (r: {
            full_name: string;
            html_url: string;
            description: string;
            stargazers_count?: number;
          }): RawCandidate => ({
            name: r.full_name,
            url: r.html_url,
            description: String(r.description).slice(0, 240),
            stars: r.stargazers_count || 0,
            source: "GitHub",
            hintCategory: cat,
          })
        );
    } catch {
      return [];
    }
  });

  // Also pull Show HN developer/AI/SaaS tools
  const hnPromise = (async () => {
    try {
      const res = await fetch(
        `https://hn.algolia.com/api/v1/search_by_date?tags=show_hn&numericFilters=points>40&hitsPerPage=8`,
        { signal: AbortSignal.timeout(6000) }
      );
      if (!res.ok) return [];
      const data = await res.json();
      const hits = Array.isArray(data?.hits) ? data.hits : [];
      return hits
        .filter((h: { url?: string; title?: string }) => h.url && h.title)
        .map(
          (h: { title: string; url: string; points?: number }): RawCandidate => ({
            name: String(h.title).replace(/^Show HN:\s*/i, "").slice(0, 72),
            url: h.url,
            description: `${h.title} (${h.points || 0} HN points)`,
            stars: h.points || 0,
            source: "Hacker News",
            hintCategory: "skills",
          })
        );
    } catch {
      return [];
    }
  })();

  const settled = await Promise.all([...ghPromises, hnPromise]);
  for (const list of settled) {
    candidates.push(...list);
  }
  return candidates;
}

const STALE_REPO_DAYS = 540; // 18 months without commits -> auto-prune
const RECHECK_INTERVAL_DAYS = 14; // re-verify every 2 weeks

async function inspectToolkitItemHealth(item: LiveToolkitItem): Promise<{
  keep: boolean;
  reason?: string;
  updated: LiveToolkitItem;
}> {
  const nowIso = new Date().toISOString();
  const ghMatch = item.url.match(/^https?:\/\/(?:www\.)?github\.com\/([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)/i);

  if (ghMatch) {
    const owner = ghMatch[1];
    const repo = ghMatch[2].replace(/\.git$/i, "");
    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "User-Agent": "indiehackers-cv-toolkit-curator",
    };
    const token = process.env.GITHUB_TOKEN?.trim();
    if (token) headers.Authorization = `Bearer ${token}`;

    try {
      const res = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
        headers,
        signal: AbortSignal.timeout(4000),
      });
      if (res.status === 404 || res.status === 410) {
        return { keep: false, reason: `GitHub repo gone (HTTP ${res.status})`, updated: item };
      }
      if (!res.ok) {
        // Rate limit or transient 5xx: keep item untouched
        return { keep: true, updated: item };
      }
      const data = (await res.json()) as {
        archived?: boolean;
        disabled?: boolean;
        pushed_at?: string;
        stargazers_count?: number;
      };
      if (data.archived || data.disabled) {
        return { keep: false, reason: "GitHub repo archived/disabled", updated: item };
      }
      if (data.pushed_at) {
        const ageDays = (Date.now() - Date.parse(data.pushed_at)) / 86_400_000;
        if (Number.isFinite(ageDays) && ageDays > STALE_REPO_DAYS) {
          return {
            keep: false,
            reason: `Abandoned repo (${Math.round(ageDays)}d since last push)`,
            updated: item,
          };
        }
      }
      return {
        keep: true,
        updated: {
          ...item,
          stars: typeof data.stargazers_count === "number" ? data.stargazers_count : item.stars,
          lastPushedAt: data.pushed_at || item.lastPushedAt,
          lastCheckedAt: nowIso,
          failCount: 0,
        },
      };
    } catch {
      return { keep: true, updated: item };
    }
  }

  // Non-GitHub URL: lightweight HEAD check (fallback GET on 405), prune on 404/410 or 2 consecutive failures
  try {
    let res = await fetch(item.url, {
      method: "HEAD",
      redirect: "follow",
      headers: { "User-Agent": "indiehackers-cv-toolkit-curator" },
      signal: AbortSignal.timeout(4000),
    });
    if (res.status === 405) {
      res = await fetch(item.url, {
        method: "GET",
        redirect: "follow",
        headers: { "User-Agent": "indiehackers-cv-toolkit-curator" },
        signal: AbortSignal.timeout(4000),
      });
    }
    if (res.status === 404 || res.status === 410) {
      return { keep: false, reason: `Dead URL (HTTP ${res.status})`, updated: item };
    }
    if (res.ok || res.status === 403 || res.status === 429) {
      // 403/429 are often Cloudflare bot challenges on live sites; treat as alive
      return {
        keep: true,
        updated: { ...item, lastCheckedAt: nowIso, failCount: 0 },
      };
    }
    const nextFails = (item.failCount ?? 0) + 1;
    if (nextFails >= 2) {
      return { keep: false, reason: `Unreachable (${nextFails} consecutive failures)`, updated: item };
    }
    return {
      keep: true,
      updated: { ...item, lastCheckedAt: nowIso, failCount: nextFails },
    };
  } catch {
    const nextFails = (item.failCount ?? 0) + 1;
    if (nextFails >= 2) {
      return { keep: false, reason: `Network dead (${nextFails} consecutive failures)`, updated: item };
    }
    return {
      keep: true,
      updated: { ...item, lastCheckedAt: nowIso, failCount: nextFails },
    };
  }
}

export async function maintainCuratedToolkit(
  items: LiveToolkitItem[],
  maxCheck = 6
): Promise<{
  items: LiveToolkitItem[];
  pruned: { name: string; url: string; reason: string }[];
  checkedCount: number;
  changed: boolean;
}> {
  const cutoff = Date.now() - RECHECK_INTERVAL_DAYS * 86_400_000;
  const dueIndices: number[] = [];

  // Pick oldest-unchecked items first
  const ranked = items
    .map((it, idx) => ({
      idx,
      ts: it.lastCheckedAt ? Date.parse(it.lastCheckedAt) || 0 : 0,
    }))
    .filter((x) => x.ts < cutoff)
    .sort((a, b) => a.ts - b.ts)
    .slice(0, maxCheck);

  for (const r of ranked) dueIndices.push(r.idx);
  if (dueIndices.length === 0) {
    return { items, pruned: [], checkedCount: 0, changed: false };
  }

  const dueSet = new Set(dueIndices);
  const checks = await Promise.all(
    dueIndices.map(async (idx) => ({
      idx,
      result: await inspectToolkitItemHealth(items[idx]),
    }))
  );
  const checkMap = new Map(checks.map((c) => [c.idx, c.result]));

  const nextItems: LiveToolkitItem[] = [];
  const pruned: { name: string; url: string; reason: string }[] = [];

  for (let i = 0; i < items.length; i++) {
    if (!dueSet.has(i)) {
      nextItems.push(items[i]);
      continue;
    }
    const res = checkMap.get(i)!;
    if (!res.keep) {
      pruned.push({
        name: items[i].name,
        url: items[i].url,
        reason: res.reason || "Expired",
      });
    } else {
      nextItems.push(res.updated);
    }
  }

  return {
    items: nextItems,
    pruned,
    checkedCount: dueIndices.length,
    changed: true,
  };
}

export async function runDailyToolkitCuration(maxAdd = 1): Promise<{
  ok: boolean;
  added: LiveToolkitItem[];
  pruned: { name: string; url: string; reason: string }[];
  checkedCount: number;
  totalCurated: number;
  skippedReason?: string;
}> {
  const existing = await getLiveCuratedToolkitItems();
  const maintenance = await maintainCuratedToolkit(existing.items, 6);
  const activeItems = maintenance.items;
  const nowIsoStart = new Date().toISOString();

  const seenUrls = new Set<string>([
    ...TOOLKIT_ITEMS.map((t) => normalizeUrl(t.url)),
    ...activeItems.map((t) => normalizeUrl(t.url)),
    ...maintenance.pruned.map((t) => normalizeUrl(t.url)),
  ]);

  const rawCandidates = await fetchToolkitCandidates();
  const freshCandidates: RawCandidate[] = [];
  const batchSeen = new Set<string>();

  for (const c of rawCandidates) {
    const key = normalizeUrl(c.url);
    if (seenUrls.has(key) || batchSeen.has(key)) continue;
    batchSeen.add(key);
    freshCandidates.push(c);
    if (freshCandidates.length >= 12) break;
  }

  if (freshCandidates.length === 0) {
    if (maintenance.changed) {
      await saveCuratedToolkitItems({ updatedAt: nowIsoStart, items: activeItems });
    }
    return {
      ok: true,
      added: [],
      pruned: maintenance.pruned,
      checkedCount: maintenance.checkedCount,
      totalCurated: activeItems.length,
      skippedReason: "No new candidates found.",
    };
  }

  const apiKey = process.env.DEEPSEEK_API_KEY || process.env.OPENAI_API_KEY;
  if (!apiKey) {
    if (maintenance.changed) {
      await saveCuratedToolkitItems({ updatedAt: nowIsoStart, items: activeItems });
    }
    return {
      ok: false,
      added: [],
      pruned: maintenance.pruned,
      checkedCount: maintenance.checkedCount,
      totalCurated: activeItems.length,
      skippedReason: "DEEPSEEK_API_KEY not configured.",
    };
  }

  const useDeepSeek = Boolean(process.env.DEEPSEEK_API_KEY);
  const baseUrl = useDeepSeek
    ? "https://api.deepseek.com/v1/chat/completions"
    : "https://api.openai.com/v1/chat/completions";
  const model = useDeepSeek ? "deepseek-chat" : "gpt-4o-mini";

  const promptPayload = freshCandidates.map((c, idx) => ({
    index: idx,
    name: c.name,
    url: c.url,
    stars: c.stars,
    source: c.source,
    hintCategory: c.hintCategory,
    description: c.description,
  }));

  try {
    const res = await fetch(baseUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: 1400,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: [
              `You are the senior curator for indiehackers.cv's Indie Hacker Toolkit.`,
              `From the candidate list below, select the best ${maxAdd} genuinely practical, production-usable tools, Agent Skills, MCP servers, UI libraries, iOS libraries, or SaaS infra tools for solo indie hackers. STRICTLY REJECT enterprise corp SDKs (IBM/SAP/Oracle/QuickBooks/Salesforce), link-only awesome-* lists, tutorials/demos, personal dotfiles, crypto bots, game mods, academic tools, or closed-source promo READMEs.`,
              `STRICT CATEGORY RULES (never misclassify!):`,
              `- "skills": ONLY AI Agent Skills (SKILL.md packs), MCP servers, and AI coding-agent workflows (NEVER generic note/snippet apps).`,
              `- "design": UI component libraries, shadcn/Tailwind kits, icons, animations, design systems.`,
              `- "ai_cost": LLM gateways, cheap models, AI SDKs, token/cost observability, prompt caching.`,
              `- "ios": SwiftUI, StoreKit 2, RevenueCat/Superwall, iOS paywall/UI/ASO stacks.`,
              `- "global": Global payments/MoR, auth, email, i18n, full-stack SaaS starter templates & overseas infra.`,
              `- "ops_risk": Error tracking, analytics, uptime monitoring, anti-bot/fraud, secrets management.`,
              `Write natural Chinese used by indie devs (keep "MCP", "AI Agent", "SaaS", "SSO" in English; zero translationese).`,
              `For each selected item, return strict JSON: { "selected": [ { "index": number, "category": "skills"|"design"|"ai_cost"|"ios"|"global"|"ops_risk", "displayName": "clean short name", "badgeEn": "2-3 words", "badgeZh": "4-8 Chinese chars", "freeTierEn": "e.g. Open Source", "freeTierZh": "e.g. 开源免费", "summaryEn": "1 crisp sentence <= 120 chars", "summaryZh": "1 crisp Chinese sentence <= 55 chars", "whenToUseEn": "1 actionable tip <= 110 chars", "whenToUseZh": "1 actionable Chinese tip <= 50 chars" } ] }`,
            ].join("\n"),
          },
          {
            role: "user",
            content: JSON.stringify(promptPayload),
          },
        ],
      }),
      signal: AbortSignal.timeout(25000),
    });

    if (!res.ok) {
      if (maintenance.changed) {
        await saveCuratedToolkitItems({ updatedAt: nowIsoStart, items: activeItems });
      }
      return {
        ok: false,
        added: [],
        pruned: maintenance.pruned,
        checkedCount: maintenance.checkedCount,
        totalCurated: activeItems.length,
        skippedReason: `AI HTTP ${res.status}`,
      };
    }

    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    const parsed = JSON.parse(content || "{}") as {
      selected?: Array<{
        index: number;
        category: ToolkitCategory;
        displayName?: string;
        badgeEn?: string;
        badgeZh?: string;
        freeTierEn?: string;
        freeTierZh?: string;
        summaryEn?: string;
        summaryZh?: string;
        whenToUseEn?: string;
        whenToUseZh?: string;
      }>;
    };

    const nowIso = new Date().toISOString();
    const added: LiveToolkitItem[] = [];

    for (const sel of (parsed.selected || []).slice(0, maxAdd)) {
      const orig = freshCandidates[sel.index];
      if (!orig) continue;
      const cat: ToolkitCategory = VALID_CATEGORIES.has(sel.category)
        ? sel.category
        : orig.hintCategory;

      added.push({
        id: `ai-${Date.now()}-${sel.index}`,
        category: cat,
        name: (sel.displayName || orig.name).slice(0, 64),
        url: orig.url,
        badge: {
          en: (sel.badgeEn || "Indie Tool").slice(0, 32),
          zh: (sel.badgeZh || "精选工具").slice(0, 24),
        },
        freeTier: {
          en: (sel.freeTierEn || "Open Source").slice(0, 40),
          zh: (sel.freeTierZh || "开源免费").slice(0, 32),
        },
        summary: {
          en: (sel.summaryEn || orig.description).slice(0, 160),
          zh: (sel.summaryZh || orig.description).slice(0, 120),
        },
        whenToUse: {
          en: (sel.whenToUseEn || "Try in your next solo build.").slice(0, 160),
          zh: (sel.whenToUseZh || "适合独立开发者直接集成提效。").slice(0, 120),
        },
        isAiCurated: true,
        addedAt: nowIso,
        lastCheckedAt: nowIso,
        failCount: 0,
        stars: orig.stars,
        source: orig.source,
      });
    }

    if (added.length === 0) {
      if (maintenance.changed) {
        await saveCuratedToolkitItems({ updatedAt: nowIso, items: activeItems });
      }
      return {
        ok: true,
        added: [],
        pruned: maintenance.pruned,
        checkedCount: maintenance.checkedCount,
        totalCurated: activeItems.length,
        skippedReason: "AI filtered out all candidates.",
      };
    }

    const merged = [...added, ...activeItems].slice(0, 24);
    const saved = await saveCuratedToolkitItems({
      updatedAt: nowIso,
      items: merged,
    });

    return {
      ok: saved,
      added,
      pruned: maintenance.pruned,
      checkedCount: maintenance.checkedCount,
      totalCurated: merged.length,
      skippedReason: saved ? undefined : "Failed to save to Supabase Storage.",
    };
  } catch (err) {
    if (maintenance.changed) {
      await saveCuratedToolkitItems({ updatedAt: nowIsoStart, items: activeItems });
    }
    return {
      ok: false,
      added: [],
      pruned: maintenance.pruned,
      checkedCount: maintenance.checkedCount,
      totalCurated: activeItems.length,
      skippedReason: err instanceof Error ? err.message : "Curator error",
    };
  }
}
