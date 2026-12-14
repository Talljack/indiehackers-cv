import {
  LAUNCH_DIRECTORIES,
  type DirectoryRegion,
  type LaunchDirectory,
} from "@/data/launch-directories";
import { getServiceSupabase } from "@/lib/billing";

export interface LiveLaunchDirectory extends LaunchDirectory {
  isAiCurated?: boolean;
  addedAt?: string;
  lastCheckedAt?: string;
  failCount?: number;
}

interface StoredDirectoriesPayload {
  updatedAt: string;
  items: LiveLaunchDirectory[];
}

const BUCKET = "toolkit";
const FILE_PATH = "curated-directories.json";
const VALID_REGIONS = new Set<DirectoryRegion>(["global", "ai", "zh", "community"]);
const BLOCKED_HOSTS = new Set([
  "github.com",
  "reddit.com",
  "x.com",
  "twitter.com",
  "medium.com",
  "youtube.com",
  "linkedin.com",
  "substack.com",
  "wikipedia.org",
  "indiehackers.cv",
]);

function normalizeHost(raw: string): string {
  try {
    return new URL(raw.trim()).hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return raw.trim().toLowerCase();
  }
}

export async function getLiveCuratedDirectories(): Promise<StoredDirectoriesPayload> {
  const admin = getServiceSupabase();
  if (!admin) return { updatedAt: "", items: [] };
  try {
    const { data, error } = await admin.storage.from(BUCKET).download(FILE_PATH);
    if (error || !data) return { updatedAt: "", items: [] };
    const parsed = JSON.parse(await data.text()) as StoredDirectoriesPayload;
    return {
      updatedAt: parsed.updatedAt || "",
      items: Array.isArray(parsed.items) ? parsed.items : [],
    };
  } catch {
    return { updatedAt: "", items: [] };
  }
}

async function saveCuratedDirectories(payload: StoredDirectoriesPayload): Promise<boolean> {
  const admin = getServiceSupabase();
  if (!admin) return false;
  try {
    const { error } = await admin.storage
      .from(BUCKET)
      .upload(FILE_PATH, Buffer.from(JSON.stringify(payload, null, 2)), {
        contentType: "application/json",
        upsert: true,
      });
    return !error;
  } catch {
    return false;
  }
}

export async function getMergedLaunchDirectories(): Promise<{
  updatedAt: string;
  curatedCount: number;
  items: LiveLaunchDirectory[];
}> {
  const live = await getLiveCuratedDirectories();
  const seenHosts = new Set<string>();
  const merged: LiveLaunchDirectory[] = [];

  for (const item of live.items) {
    const host = normalizeHost(item.url);
    if (!host || seenHosts.has(host)) continue;
    seenHosts.add(host);
    merged.push({ ...item, isAiCurated: true });
  }
  for (const item of LAUNCH_DIRECTORIES) {
    const host = normalizeHost(item.url);
    if (!host || seenHosts.has(host)) continue;
    seenHosts.add(host);
    merged.push(item);
  }
  return {
    updatedAt: live.updatedAt,
    curatedCount: live.items.length,
    items: merged,
  };
}

async function isUrlAlive(url: string): Promise<boolean> {
  if (!/^https:\/\//i.test(url)) return false;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: { "User-Agent": "indiehackers-cv-directory-bot/1.0" },
    });
    return res.status >= 200 && res.status < 400;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function discoverDirectoryCandidates(): Promise<
  { title: string; url: string; content: string }[]
> {
  const tavilyKey = process.env.TAVILY_API_KEY?.trim();
  if (!tavilyKey) return [];

  const queries = [
    "submit your SaaS startup product launch directory free 2025 2026",
    "best AI tool directories submit product free dofollow indie hackers",
  ];

  const results: { title: string; url: string; content: string }[] = [];
  for (const query of queries) {
    try {
      const res = await fetch("https://api.tavily.com/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: tavilyKey,
          query,
          max_results: 8,
          search_depth: "basic",
        }),
      });
      if (!res.ok) continue;
      const data = (await res.json()) as {
        results?: { title?: string; url?: string; content?: string }[];
      };
      for (const r of data.results || []) {
        if (!r.url || !r.title) continue;
        results.push({
          title: r.title,
          url: r.url,
          content: (r.content || "").slice(0, 600),
        });
      }
    } catch {
      // ignore single query failure
    }
  }
  return results;
}

export async function runDailyDirectoryCuration(maxAdd = 1): Promise<{
  ok: boolean;
  added: LiveLaunchDirectory[];
  pruned: string[];
  totalCurated: number;
  skippedReason?: string;
}> {
  const existing = await getLiveCuratedDirectories();
  const nowIso = new Date().toISOString();
  const pruned: string[] = [];
  const activeItems: LiveLaunchDirectory[] = [];

  // 14-day rolling link health check on previously curated directories
  const fourteenDaysMs = 14 * 24 * 60 * 60 * 1000;
  let changed = false;
  for (const item of existing.items) {
    const lastTs = item.lastCheckedAt ? Date.parse(item.lastCheckedAt) : 0;
    if (Date.now() - lastTs > fourteenDaysMs) {
      const alive = await isUrlAlive(item.url);
      changed = true;
      if (!alive) {
        const fails = (item.failCount || 0) + 1;
        if (fails >= 2) {
          pruned.push(item.name);
          continue;
        }
        activeItems.push({ ...item, failCount: fails, lastCheckedAt: nowIso });
        continue;
      }
      activeItems.push({ ...item, failCount: 0, lastCheckedAt: nowIso });
    } else {
      activeItems.push(item);
    }
  }

  const seenHosts = new Set<string>([
    ...LAUNCH_DIRECTORIES.map((d) => normalizeHost(d.url)),
    ...activeItems.map((d) => normalizeHost(d.url)),
  ]);

  const rawCandidates = await discoverDirectoryCandidates();
  if (rawCandidates.length === 0) {
    if (changed) {
      await saveCuratedDirectories({ updatedAt: nowIso, items: activeItems });
    }
    return {
      ok: true,
      added: [],
      pruned,
      totalCurated: activeItems.length,
      skippedReason: "No Tavily candidates found.",
    };
  }

  const apiKey = process.env.DEEPSEEK_API_KEY || process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return {
      ok: false,
      added: [],
      pruned,
      totalCurated: activeItems.length,
      skippedReason: "DEEPSEEK_API_KEY not configured.",
    };
  }

  const baseUrl = process.env.DEEPSEEK_API_KEY
    ? "https://api.deepseek.com/v1/chat/completions"
    : "https://api.openai.com/v1/chat/completions";
  const model = process.env.DEEPSEEK_API_KEY ? "deepseek-chat" : "gpt-4o-mini";

  const prompt = `You curate high-signal product launch directories for indie hackers (similar to Product Hunt, BetaList, There's An AI For That, Uneed, MicroLaunch).
Already listed hosts (DO NOT repeat): ${Array.from(seenHosts).slice(0, 80).join(", ")}.

From the search snippets below, extract up to ${maxAdd} REAL, ACTIVE, STANDALONE product submission directories where an indie maker can actually submit their SaaS / AI / mobile app.
STRICT REJECTION RULES:
- NEVER return blog posts, listicles ("50 best directories"), Reddit threads, GitHub repos, or agency paid-submission services.
- Only return actual directory homepages + their real submission page URL.
- Must be genuinely useful for solo indie hackers (qualityScore >= 7).

Search snippets:
${JSON.stringify(rawCandidates.slice(0, 12))}

Return ONLY valid JSON:
{
  "directories": [
    {
      "id": "kebab-case-id",
      "name": "Directory Name",
      "url": "https://directory.com",
      "submitUrl": "https://directory.com/submit",
      "region": "global" | "ai" | "zh" | "community",
      "dr": 45,
      "linkType": "DoFollow" | "NoFollow" | "Community",
      "pricing": "Free" | "Freemium" | "Paid",
      "tipEn": "1 crisp actionable submission tip in English",
      "tipZh": "1 句具体实用的中文提交建议",
      "qualityScore": 8
    }
  ]
}`;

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
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: "You output strict JSON only." },
          { role: "user", content: prompt },
        ],
      }),
    });
    if (!res.ok) {
      return {
        ok: false,
        added: [],
        pruned,
        totalCurated: activeItems.length,
        skippedReason: `LLM HTTP ${res.status}`,
      };
    }

    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const parsed = JSON.parse(json.choices?.[0]?.message?.content || "{}") as {
      directories?: (LaunchDirectory & { qualityScore?: number })[];
    };

    const added: LiveLaunchDirectory[] = [];
    for (const d of parsed.directories || []) {
      if (added.length >= maxAdd) break;
      if (!d?.name || !d?.url || !/^https:\/\//i.test(d.url)) continue;
      if (Number(d.qualityScore || 0) < 7) continue;
      const host = normalizeHost(d.url);
      if (!host || seenHosts.has(host) || BLOCKED_HOSTS.has(host)) continue;
      if (!(await isUrlAlive(d.url))) continue;

      const submitUrl =
        d.submitUrl && /^https:\/\//i.test(d.submitUrl) ? d.submitUrl : d.url;
      const cleanId = (d.id || d.name)
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-|-$/g, "");
      if (!cleanId) continue;

      const entry: LiveLaunchDirectory = {
        id: cleanId,
        name: d.name.trim().slice(0, 48),
        url: d.url.trim(),
        submitUrl: submitUrl.trim(),
        region: VALID_REGIONS.has(d.region) ? d.region : "global",
        dr: Math.max(10, Math.min(95, Math.round(Number(d.dr) || 40))),
        linkType:
          d.linkType === "DoFollow" ||
          d.linkType === "NoFollow" ||
          d.linkType === "Community"
            ? d.linkType
            : "DoFollow",
        pricing:
          d.pricing === "Free" || d.pricing === "Freemium" || d.pricing === "Paid"
            ? d.pricing
            : "Freemium",
        tipEn: (d.tipEn || "Submit with crisp tagline and screenshot.").slice(0, 180),
        tipZh: (d.tipZh || "准备好一句话定位与产品截图，优先免费通道提交。").slice(0, 180),
        isAiCurated: true,
        addedAt: nowIso,
        lastCheckedAt: nowIso,
        failCount: 0,
      };
      seenHosts.add(host);
      added.push(entry);
    }

    if (added.length > 0 || changed) {
      const nextItems = [...added, ...activeItems].slice(0, 40);
      await saveCuratedDirectories({ updatedAt: nowIso, items: nextItems });
      return {
        ok: true,
        added,
        pruned,
        totalCurated: nextItems.length,
      };
    }

    return {
      ok: true,
      added: [],
      pruned,
      totalCurated: activeItems.length,
      skippedReason: "No new directories passed live URL & quality gate.",
    };
  } catch (err) {
    return {
      ok: false,
      added: [],
      pruned,
      totalCurated: activeItems.length,
      skippedReason: err instanceof Error ? err.message : "error",
    };
  }
}
