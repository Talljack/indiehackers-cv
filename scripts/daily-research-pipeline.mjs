#!/usr/bin/env node
/**
 * Daily Multi-Platform Indie Hacker Research Pipeline
 * Designed to run daily in GitHub Actions (.github/workflows/daily-indie-research.yml)
 * or locally via `pnpm research:daily`.
 *
 * Sanctioned Public Sources:
 *  - Hacker News (Algolia API: Show HN + MRR/SaaS launches)
 *  - Product Hunt (Public Atom feed)
 *  - V2EX 分享创造 (Official public JSON API — Chinese indie hackers)
 *  - Reddit (r/SaaS, r/SideProject, r/indiehackers public JSON/RSS)
 *  - GitHub Search API (Rising open-source indie SaaS / AI tools)
 *  - Optional RSSHub feeds (X / Jike / Starter Story / Indie Hackers) via env
 *  - Optional AI bilingual enrichment via OPENAI_API_KEY / DEEPSEEK_API_KEY
 */

import fs from "node:fs";
import path from "node:path";

// Auto-load .env.local when running locally (GitHub Actions injects env directly)
const envLocalPath = path.join(process.cwd(), ".env.local");
if (fs.existsSync(envLocalPath)) {
  for (const line of fs.readFileSync(envLocalPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const k = trimmed.slice(0, eq).trim();
    const v = trimmed.slice(eq + 1).trim();
    if (k && !process.env[k]) process.env[k] = v;
  }
}

const DATA_DIR = path.join(process.cwd(), "data");
const FEED_FILE = path.join(DATA_DIR, "daily-feed.json");
const MAX_STORED_ITEMS = 120;

const USER_AGENT =
  "indiehackers-cv-bot/1.0 (+https://indiehackers.cv; daily research)";

async function fetchJson(url, extraHeaders = {}) {
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json", ...extraHeaders },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function fetchText(url, extraHeaders = {}) {
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, ...extraHeaders },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

function stripHtml(str = "") {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function extractMrrSignal(text = "") {
  const match = text.match(
    /\$[\d,.]+\s*[kKmM]?\s*(?:\/\s*(?:mo|month|yr|year)|MRR|ARR|revenue|sales)/i
  );
  return match ? match[0].trim() : null;
}

function scoreIndieItem({ title, summary, points = 0, mrrSignal }) {
  let score = Math.min(50, Math.round(Math.log10(Math.max(1, points) + 1) * 20));
  const combined = `${title} ${summary}`.toLowerCase();
  const keywords = [
    "mrr",
    "arr",
    "solo",
    "bootstrapped",
    "indie",
    "saas",
    "stripe",
    "launched",
    "exit",
    "acquired",
    "独立开发",
    "出海",
    "美金",
    "变现",
    "副业",
  ];
  for (const kw of keywords) {
    if (combined.includes(kw)) score += 6;
  }
  if (mrrSignal) score += 20;
  return Math.min(100, score);
}

/** 1. Hacker News Show HN (Algolia API) */
async function pullHackerNews() {
  const since = Math.floor(Date.now() / 1000) - 7 * 24 * 3600;
  const url = `https://hn.algolia.com/api/v1/search?tags=show_hn&numericFilters=created_at_i>${since},points>15&hitsPerPage=20`;
  const data = await fetchJson(url);
  return (data.hits || []).map((hit) => {
    const title = hit.title || "";
    const summary = stripHtml(hit.story_text || "").slice(0, 220);
    const mrrSignal = extractMrrSignal(`${title} ${summary}`);
    return {
      id: `hn-${hit.objectID}`,
      source: "hacker_news",
      sourceLabel: "Hacker News",
      title,
      summary: summary || "Show HN indie launch discussion on Hacker News.",
      author: hit.author || "hn_maker",
      url: hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`,
      discussionUrl: `https://news.ycombinator.com/item?id=${hit.objectID}`,
      points: hit.points || 0,
      comments: hit.num_comments || 0,
      mrrSignal,
      lang: "en",
      publishedAt: hit.created_at,
      score: scoreIndieItem({ title, summary, points: hit.points, mrrSignal }),
    };
  });
}

/** 2. Product Hunt Public Atom Feed */
async function pullProductHunt() {
  const xml = await fetchText("https://www.producthunt.com/feed");
  const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].slice(0, 15);
  return entries.map((match, idx) => {
    const block = match[1];
    const title = stripHtml(
      (block.match(/<title[^>]*>([\s\S]*?)<\/title>/) || [])[1] || ""
    );
    const link =
      (block.match(/<link[^>]*href="([^"]+)"/) || [])[1] ||
      "https://www.producthunt.com";
    const summary = stripHtml(
      (block.match(/<content[^>]*>([\s\S]*?)<\/content>/) || [])[1] || ""
    ).slice(0, 220);
    const author = stripHtml(
      (block.match(/<name>([\s\S]*?)<\/name>/) || [])[1] || "PH Maker"
    );
    const published =
      (block.match(/<published>([\s\S]*?)<\/published>/) || [])[1] ||
      new Date().toISOString();
    const idRaw =
      (block.match(/<id>([\s\S]*?)<\/id>/) || [])[1] || `ph-${idx}-${Date.now()}`;
    const mrrSignal = extractMrrSignal(`${title} ${summary}`);

    return {
      id: `ph-${Buffer.from(idRaw).toString("base64url").slice(0, 16)}`,
      source: "product_hunt",
      sourceLabel: "Product Hunt",
      title,
      summary: summary || "Featured launch on Product Hunt.",
      author,
      url: link,
      discussionUrl: link,
      points: 50,
      comments: 0,
      mrrSignal,
      lang: "en",
      publishedAt: published,
      score: scoreIndieItem({ title, summary, points: 50, mrrSignal }),
    };
  });
}

/** 3. V2EX 分享创造 (Chinese Indie Developers) */
async function pullV2exCreate() {
  const topics = await fetchJson(
    "https://www.v2ex.com/api/topics/show.json?node_name=create"
  );
  return (Array.isArray(topics) ? topics : []).slice(0, 15).map((t) => {
    const title = t.title || "";
    const summary = stripHtml(t.content || "").slice(0, 220);
    const mrrSignal = extractMrrSignal(`${title} ${summary}`);
    return {
      id: `v2ex-${t.id}`,
      source: "v2ex_create",
      sourceLabel: "V2EX 分享创造",
      title,
      summary: summary || "中文独立开发者在 V2EX 分享创造节点发布的新作品。",
      author: t.member?.username || "v2ex_maker",
      url: t.url || `https://www.v2ex.com/t/${t.id}`,
      discussionUrl: t.url || `https://www.v2ex.com/t/${t.id}`,
      points: (t.replies || 0) * 3,
      comments: t.replies || 0,
      mrrSignal,
      lang: "zh",
      publishedAt: t.created
        ? new Date(t.created * 1000).toISOString()
        : new Date().toISOString(),
      score: scoreIndieItem({
        title,
        summary,
        points: (t.replies || 0) * 3,
        mrrSignal,
      }),
    };
  });
}

/** 4. Reddit r/SaaS & r/SideProject (RSS feed with JSON fallback) */
async function pullReddit() {
  const subs = ["SaaS", "SideProject", "indiehackers"];
  const items = [];
  for (const sub of subs) {
    try {
      const xml = await fetchText(
        `https://www.reddit.com/r/${sub}/top/.rss?t=week&limit=8`,
        { Accept: "application/atom+xml, application/xml" }
      );
      const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].slice(
        0,
        8
      );
      for (const m of entries) {
        const b = m[1];
        const title = stripHtml(
          (b.match(/<title[^>]*>([\s\S]*?)<\/title>/) || [])[1] || ""
        );
        const link =
          (b.match(/<link[^>]*href="([^"]+)"/) || [])[1] ||
          `https://www.reddit.com/r/${sub}`;
        const summary = stripHtml(
          (b.match(/<content[^>]*>([\s\S]*?)<\/content>/) || [])[1] || ""
        ).slice(0, 220);
        const author = stripHtml(
          (b.match(/<name>([\s\S]*?)<\/name>/) || [])[1] || "redditor"
        ).replace(/^\/u\//, "");
        const updated =
          (b.match(/<updated>([\s\S]*?)<\/updated>/) || [])[1] ||
          new Date().toISOString();
        const idRaw =
          (b.match(/<id>([\s\S]*?)<\/id>/) || [])[1] || link;
        const mrrSignal = extractMrrSignal(`${title} ${summary}`);
        items.push({
          id: `reddit-${Buffer.from(idRaw).toString("base64url").slice(0, 16)}`,
          source: "reddit",
          sourceLabel: `r/${sub}`,
          title,
          summary: summary || `Top indie post in r/${sub}.`,
          author,
          url: link,
          discussionUrl: link,
          points: 40,
          comments: 0,
          mrrSignal,
          lang: "en",
          publishedAt: updated,
          score: scoreIndieItem({ title, summary, points: 40, mrrSignal }),
        });
      }
    } catch (err) {
      console.warn(`Reddit r/${sub} skipped:`, err.message);
    }
  }
  return items;
}

/** 5. GitHub Rising Indie SaaS / Tools (last 14 days) */
async function pullGithubRising() {
  const sinceDate = new Date(Date.now() - 14 * 24 * 3600 * 1000)
    .toISOString()
    .slice(0, 10);
  const headers = {};
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  const url = `https://api.github.com/search/repositories?q=(saas+OR+indie+OR+micro-saas)+created:>${sinceDate}&sort=stars&order=desc&per_page=10`;
  const data = await fetchJson(url, headers);
  return (data.items || []).map((repo) => {
    const title = `${repo.full_name} — ${repo.description || "Open-source indie project"}`;
    const summary = repo.description || "Trending indie repository on GitHub.";
    return {
      id: `gh-${repo.id}`,
      source: "github",
      sourceLabel: "GitHub Rising",
      title: repo.name,
      summary: summary.slice(0, 220),
      author: repo.owner?.login || "github_dev",
      url: repo.homepage || repo.html_url,
      discussionUrl: repo.html_url,
      points: repo.stargazers_count || 0,
      comments: repo.open_issues_count || 0,
      mrrSignal: null,
      lang: "en",
      publishedAt: repo.created_at,
      score: scoreIndieItem({
        title,
        summary,
        points: repo.stargazers_count,
        mrrSignal: null,
      }),
    };
  });
}

/** 6. Curated RSS & Atom Feeds (Starter Story, Indie Hackers, Failory, BetaList, Founder Blogs, Chinese Picks) */
async function pullCustomRssFeeds() {
  const defaultFeeds = [
    "https://www.starterstory.com/rss",
    "https://www.indiehackers.com/feed.xml",
    "https://www.failory.com/blog/rss.xml",
    "https://betalist.com/feed",
    "https://blog.acquire.com/feed/",
    "https://levels.io/rss/",
    "https://thebootstrappedfounder.com/feed/",
    "https://news.tonydinh.com/feed",
    "https://plausible.io/blog/feed.xml",
    "https://blog.tally.so/rss/",
    "https://www.ruanyifeng.com/blog/atom.xml",
    "https://www.buzzing.cc/feed.xml",
  ];
  const extra = (process.env.EXTRA_RSS_FEEDS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const urls = Array.from(new Set([...defaultFeeds, ...extra]));
  const items = [];

  const results = await Promise.allSettled(
    urls.map(async (feedUrl) => {
      const xml = await fetchText(feedUrl);
      const host = new URL(feedUrl).hostname.replace(/^www\./, "");
      const rssBlocks = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)];
      const atomBlocks = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)];
      const blocks = (rssBlocks.length > 0 ? rssBlocks : atomBlocks).slice(
        0,
        8
      );
      const feedItems = [];
      for (const m of blocks) {
        const b = m[1];
        const title = stripHtml(
          (b.match(/<title[^>]*>([\s\S]*?)<\/title>/) || [])[1] || ""
        );
        const link = stripHtml(
          (b.match(/<link>([\s\S]*?)<\/link>/) ||
            b.match(/<link[^>]*href="([^"]+)"/) ||
            [])[1] || feedUrl
        );
        const summary = stripHtml(
          (b.match(/<description[^>]*>([\s\S]*?)<\/description>/) ||
            b.match(/<summary[^>]*>([\s\S]*?)<\/summary>/) ||
            b.match(/<content[^>]*>([\s\S]*?)<\/content>/) ||
            [])[1] || ""
        ).slice(0, 220);
        const pubDate = stripHtml(
          (b.match(/<pubDate>([\s\S]*?)<\/pubDate>/) ||
            b.match(/<published>([\s\S]*?)<\/published>/) ||
            b.match(/<updated>([\s\S]*?)<\/updated>/) ||
            [])[1] || new Date().toISOString()
        );
        const mrrSignal = extractMrrSignal(`${title} ${summary}`);
        feedItems.push({
          id: `rss-${Buffer.from(link).toString("base64url").slice(0, 16)}`,
          source: "rss_custom",
          sourceLabel: host,
          title,
          summary,
          author: host,
          url: link,
          discussionUrl: link,
          points: 30,
          comments: 0,
          mrrSignal,
          lang: /[\u4e00-\u9fa5]/.test(title) ? "zh" : "en",
          publishedAt: new Date(pubDate).toISOString(),
          score: scoreIndieItem({ title, summary, points: 30, mrrSignal }),
        });
      }
      return feedItems;
    })
  );

  for (const r of results) {
    if (r.status === "fulfilled") items.push(...r.value);
  }
  return items;
}

/** Optional AI Bilingual Tagline Enrichment (only runs if OPENAI_API_KEY is set) */
async function enrichTopItemsWithAI(items) {
  const apiKey = process.env.OPENAI_API_KEY || process.env.DEEPSEEK_API_KEY;
  if (!apiKey || items.length === 0) return items;

  const baseUrl = process.env.DEEPSEEK_API_KEY
    ? "https://api.deepseek.com/v1/chat/completions"
    : "https://api.openai.com/v1/chat/completions";
  const model = process.env.DEEPSEEK_API_KEY ? "deepseek-chat" : "gpt-4o-mini";

  const batch = items.slice(0, 12);
  try {
    const res = await fetch(baseUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              'You summarize indie hacker launches for beginners. Return JSON: { "summaries": [ { "id": "...", "takeawayZh": "一句话中文亮点", "takeawayEn": "One-line English takeaway" } ] }',
          },
          {
            role: "user",
            content: JSON.stringify(
              batch.map((i) => ({
                id: i.id,
                title: i.title,
                summary: i.summary,
                mrrSignal: i.mrrSignal,
              }))
            ),
          },
        ],
      }),
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) return items;
    const json = await res.json();
    const parsed = JSON.parse(json.choices?.[0]?.message?.content || "{}");
    const byId = new Map(
      (parsed.summaries || []).map((s) => [s.id, s])
    );
    return items.map((item) => {
      const enriched = byId.get(item.id);
      return enriched
        ? {
            ...item,
            aiTakeaway: {
              en: enriched.takeawayEn || item.summary,
              zh: enriched.takeawayZh || item.summary,
            },
          }
        : item;
    });
  } catch (err) {
    console.warn("AI enrichment skipped:", err.message);
    return items;
  }
}

async function main() {
  console.log("🚀 Starting Daily Indie Hacker Research Pipeline...");

  const tasks = [
    ["Hacker News", pullHackerNews()],
    ["Product Hunt", pullProductHunt()],
    ["V2EX 分享创造", pullV2exCreate()],
    ["Reddit", pullReddit()],
    ["GitHub Rising", pullGithubRising()],
    ["Custom RSS", pullCustomRssFeeds()],
  ];

  const settled = await Promise.allSettled(tasks.map(([, p]) => p));
  const freshItems = [];
  const sourceStats = {};

  settled.forEach((result, i) => {
    const name = tasks[i][0];
    if (result.status === "fulfilled") {
      sourceStats[name] = result.value.length;
      freshItems.push(...result.value);
      console.log(`  ✓ ${name}: ${result.value.length} items`);
    } else {
      sourceStats[name] = 0;
      console.warn(`  ⚠ ${name} failed: ${result.reason?.message}`);
    }
  });

  // Load existing feed to preserve history & deduplicate
  let existingItems = [];
  if (fs.existsSync(FEED_FILE)) {
    try {
      const prev = JSON.parse(fs.readFileSync(FEED_FILE, "utf8"));
      existingItems = Array.isArray(prev.items) ? prev.items : [];
    } catch {
      existingItems = [];
    }
  }

  const dedupMap = new Map();
  for (const item of [...freshItems, ...existingItems]) {
    if (!item?.id || !item?.title) continue;
    if (!dedupMap.has(item.id)) {
      dedupMap.set(item.id, item);
    }
  }

  let merged = Array.from(dedupMap.values())
    .sort((a, b) => {
      const scoreDiff = (b.score || 0) - (a.score || 0);
      if (Math.abs(scoreDiff) > 8) return scoreDiff;
      return (
        new Date(b.publishedAt || 0).getTime() -
        new Date(a.publishedAt || 0).getTime()
      );
    })
    .slice(0, MAX_STORED_ITEMS);

  merged = await enrichTopItemsWithAI(merged);

  fs.mkdirSync(DATA_DIR, { recursive: true });
  const payload = {
    updatedAt: new Date().toISOString(),
    totalItems: merged.length,
    sourceStats,
    items: merged,
  };

  fs.writeFileSync(FEED_FILE, JSON.stringify(payload, null, 2), "utf8");
  console.log(`✅ Pipeline finished! Saved ${merged.length} items to ${FEED_FILE}`);
}

main();
