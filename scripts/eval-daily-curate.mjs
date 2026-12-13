#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const ENV_PATH = path.join(ROOT, ".env.local");
const ROUTE_PATH = path.join(ROOT, "src/app/api/cron/daily-curate/route.ts");
const DATASET_PATH = path.join(ROOT, "benchmarks/daily-curate/dataset.json");
const RESULTS_PATH = path.join(ROOT, "benchmarks/daily-curate/results.json");

// Load .env.local
if (fs.existsSync(ENV_PATH)) {
  for (const line of fs.readFileSync(ENV_PATH, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
}

const API_KEY = process.env.DEEPSEEK_API_KEY;
const BASE_URL = (process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com").replace(/\/$/, "");
if (!API_KEY) {
  console.error("Missing DEEPSEEK_API_KEY in .env.local");
  process.exit(1);
}

// Mirror exact pre-filter constants from route.ts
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
const ROUNDUP_RE =
  /\b(?:top\s+\d+|\d+\s+(?:best|profitable|ideas|examples|tools|micro-saas|startups|chrome extensions|founders)|best\s+micro[- ]?saas|saas\s+ideas|startup\s+ideas|roundup|listicle|ideas\s+for\s+solopreneurs|this\s+week\s+in|weekly\s+(?:roundup|digest|recap)|newsletter|revenue\s+report)\b/i;
const PROVEN_REV_RE =
  /\$\s?\d[\d,.]*(?:k|m)?\s*(?:\/\s?mo|\/month|mrr|arr|revenue|profit|per month|in sales)|profitable|paying customers|sold.*?\$\d|exited.*?\$\d|for\s+\$\d/i;
const CJK_RE = /[\u4e00-\u9fff]/;
const TRANSLATIONESE_RE = /(AI\s*代理|软件即服务|多玩家)/;

// Extract exact prompt template from route.ts so benchmark always tests live production prompt!
const routeSrc = fs.readFileSync(ROUTE_PATH, "utf8");
const promptMatch = routeSrc.match(/const prompt = `([\s\S]*?)`;\n\n  const res = await fetch/);
if (!promptMatch) {
  console.error("Could not extract prompt template from daily-curate/route.ts");
  process.exit(1);
}
const PROMPT_TEMPLATE = promptMatch[1];

const tempMatch = routeSrc.match(/temperature:\s*([0-9.]+)/);
const TEMPERATURE = tempMatch ? Number(tempMatch[1]) : 0.55;

function normalizeHost(rawUrl) {
  try {
    const u = new URL(rawUrl.startsWith("http") ? rawUrl : `https://${rawUrl}`);
    return u.hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return null;
  }
}

function buildPrompt(tc) {
  const c = tc.candidate;
  return PROMPT_TEMPLATE
    .replaceAll("${args.candidate.sourceName}", c.sourceName)
    .replaceAll("${args.candidate.points}", String(c.points))
    .replaceAll("${args.candidate.comments}", String(c.comments))
    .replaceAll("${args.candidate.title}", c.title)
    .replaceAll("${args.candidate.author}", c.author)
    .replaceAll("${args.candidate.productUrl}", c.productUrl)
    .replaceAll("${args.candidate.discussionUrl}", c.discussionUrl)
    .replaceAll('${args.monetizationSignals || "None detected"}', tc.monetizationSignals || "None detected")
    .replaceAll("${args.candidate.rawText}", c.rawText)
    .replaceAll("${args.hnExtra}", "")
    .replaceAll("${args.websiteExcerpt}", tc.websiteExcerpt)
    .replaceAll("${new Date().getFullYear()}", String(new Date().getFullYear()));
}

async function callDeepSeek(prompt) {
  const t0 = Date.now();
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      model: "deepseek-chat",
      temperature: TEMPERATURE,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: "Output strictly valid JSON only." },
        { role: "user", content: prompt },
      ],
    }),
    signal: AbortSignal.timeout(30000),
  });
  const ms = Date.now() - t0;
  if (!res.ok) return { error: `HTTP ${res.status}`, ms };
  const data = await res.json();
  const raw = data.choices?.[0]?.message?.content?.trim() || "";
  const cleaned = raw.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/\s*```$/i, "").trim();
  try {
    return { ai: JSON.parse(cleaned), ms };
  } catch (e) {
    return { error: `JSON parse failed: ${e.message}`, ms };
  }
}

async function evalCase(tc) {
  const c = tc.candidate;
  const host = normalizeHost(c.productUrl) || "";
  const combined = `${c.title} ${c.rawText}`;

  // Stage 1: Deterministic pre-filters (same as route.ts)
  let preRejectedReason = null;
  if (BLOCKED_HOSTS.has(host)) {
    preRejectedReason = `blocked host (${host})`;
  } else if (CODE_HOST_RE.test(host) && !PROVEN_REV_RE.test(combined)) {
    preRejectedReason = `code repo without proven revenue (${host})`;
  } else if (ROUNDUP_RE.test(c.title)) {
    preRejectedReason = `listicle/roundup title`;
  } else if (!c.sourceName.startsWith("Tavily") && !PROVEN_REV_RE.test(combined)) {
    preRejectedReason = `non-Tavily candidate without proven revenue signal`;
  }

  if (preRejectedReason) {
    const passed = tc.expectPass === false;
    return {
      id: tc.id,
      bucket: tc.bucket,
      expectPass: tc.expectPass,
      actualPass: false,
      stage: "pre-filter",
      reason: preRejectedReason,
      ms: 0,
      passed,
      failures: passed ? [] : [`false_negative_prefilter: ${preRejectedReason}`],
    };
  }

  // Stage 2: DeepSeek curation + post-gates (same as route.ts)
  const { ai, error, ms } = await callDeepSeek(buildPrompt(tc));
  if (error || !ai) {
    return {
      id: tc.id,
      bucket: tc.bucket,
      expectPass: tc.expectPass,
      actualPass: false,
      stage: "llm-error",
      reason: error || "empty",
      ms,
      passed: false,
      failures: [`llm_error: ${error}`],
    };
  }

  const relScore = Number(ai.commercialRelevanceScore ?? 0);
  const isTavily = c.sourceName.startsWith("Tavily");
  const isCodeRepo = CODE_HOST_RE.test(host);
  const totalMrr = typeof ai.totalMrr === "number" && ai.totalMrr >= 0 ? Math.round(ai.totalMrr) : 0;
  const products = Array.isArray(ai.products) ? ai.products : [];
  const firstExitPrice = products.length > 0 ? String(products[0]?.exitPrice || "") : "";
  const hasVerifiedExit = ai.category === "micro_saas_exit" && /\$\s?\d/.test(firstExitPrice);

  const scoreGate = isTavily ? relScore >= 8 : relScore >= 7 && !isCodeRepo;
  const profitGate = totalMrr >= 500 || hasVerifiedExit;
  const outUrlForGate = String(ai.website || products[0]?.url || c.productUrl);
  const outHostForGate = normalizeHost(outUrlForGate) || "";
  const realUrlGate = Boolean(outHostForGate) && !INTERVIEW_HOST_RE.test(outHostForGate) && !BLOCKED_HOSTS.has(outHostForGate);
  const bilingualComplete =
    String(ai.headlineEn || "").length >= 12 &&
    String(ai.summaryEn || "").length >= 30 &&
    String(ai.howFirstDollarEn || "").length >= 30 &&
    String(ai.promoX || "").length >= 20 &&
    CJK_RE.test(String(ai.headlineZh || "")) &&
    CJK_RE.test(String(ai.summaryZh || "")) &&
    CJK_RE.test(String(ai.howFirstDollarZh || "")) &&
    CJK_RE.test(String(ai.promoXhs || "")) &&
    CJK_RE.test(String(ai.promoJike || "")) &&
    Array.isArray(ai.growthPlaybook) && ai.growthPlaybook.length >= 2 &&
    Array.isArray(ai.beginnerTakeaways) && ai.beginnerTakeaways.length >= 2;

  const actualPass = scoreGate && profitGate && realUrlGate && bilingualComplete;
  const failures = [];

  // 10 Deterministic Judges
  if (actualPass !== tc.expectPass) {
    failures.push(
      `gate_accuracy: expected=${tc.expectPass} actual=${actualPass} (score=${relScore}, mrr=${totalMrr}, exit="${firstExitPrice}", bilingual=${bilingualComplete})`
    );
  }

  if (tc.expectPass && actualPass) {
    // Check MRR accuracy & no ARR confusion
    if (typeof tc.expectedMrrMin === "number" && (totalMrr < tc.expectedMrrMin || totalMrr > tc.expectedMrrMax)) {
      failures.push(`mrr_accuracy: got $${totalMrr}, expected $${tc.expectedMrrMin}-$${tc.expectedMrrMax}`);
    }
    if (tc.expectedExit && !hasVerifiedExit && totalMrr < 500) {
      failures.push(`exit_extraction: missing exitPrice or micro_saas_exit category`);
    }
    // Real product URL check
    const outUrl = String(ai.website || products[0]?.url || "");
    const outHost = normalizeHost(outUrl) || "";
    if (!outHost || INTERVIEW_HOST_RE.test(outHost) || BLOCKED_HOSTS.has(outHost)) {
      failures.push(`real_product_url: leaked non-product URL "${outUrl}"`);
    } else if (tc.expectedHost && outHost !== tc.expectedHost) {
      failures.push(`real_product_url: got "${outHost}", expected "${tc.expectedHost}"`);
    }
    // No translationese
    const zhBlob = `${ai.headlineZh} ${ai.summaryZh} ${ai.howFirstDollarZh} ${ai.promoXhs} ${ai.promoJike}`;
    if (TRANSLATIONESE_RE.test(zhBlob)) {
      failures.push(`no_translationese: matched ${zhBlob.match(TRANSLATIONESE_RE)?.[0]}`);
    }
    // PromoX length
    if (String(ai.promoX || "").length > 280) {
      failures.push(`promo_x_length: ${String(ai.promoX).length} chars > 280`);
    }
  }

  if (!tc.expectPass && actualPass) {
    if (tc.bucket === "day1_zero_mrr") failures.push("no_day1_leak");
    if (tc.bucket === "listicle_roundup") failures.push("no_listicle_leak");
  }

  return {
    id: tc.id,
    bucket: tc.bucket,
    expectPass: tc.expectPass,
    actualPass,
    score: relScore,
    totalMrr,
    exitPrice: firstExitPrice,
    website: ai.website || "",
    stage: "llm",
    ms,
    passed: failures.length === 0,
    failures,
  };
}

async function runPool(items, concurrency, fn) {
  const results = new Array(items.length);
  let cursor = 0;
  const workers = Array.from({ length: concurrency }, async () => {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await fn(items[idx]);
    }
  });
  await Promise.all(workers);
  return results;
}

const dataset = JSON.parse(fs.readFileSync(DATASET_PATH, "utf8"));
const CONCURRENCY = Number(process.env.CONCURRENCY || 10);
const tStart = Date.now();
console.log(`Running daily-curate benchmark: ${dataset.length} cases (concurrency=${CONCURRENCY}, temp=${TEMPERATURE})...`);

const results = await runPool(dataset, CONCURRENCY, evalCase);
const totalSec = ((Date.now() - tStart) / 1000).toFixed(1);
const passedCount = results.filter((r) => r.passed).length;
const pct = ((passedCount / results.length) * 100).toFixed(1);

const byBucket = {};
for (const r of results) {
  byBucket[r.bucket] ??= { pass: 0, total: 0 };
  byBucket[r.bucket].total += 1;
  if (r.passed) byBucket[r.bucket].pass += 1;
}

console.log(`\n=== SCORE: ${passedCount}/${results.length} (${pct}%) in ${totalSec}s ===`);
for (const [b, s] of Object.entries(byBucket)) {
  console.log(`  - ${b}: ${s.pass}/${s.total}`);
}

const failed = results.filter((r) => !r.passed);
if (failed.length > 0) {
  console.log(`\nFailed cases (${failed.length}):`);
  for (const f of failed) {
    console.log(`  [FAIL] ${f.id} (${f.bucket}): ${f.failures.join(" | ")}`);
  }
}

const history = fs.existsSync(RESULTS_PATH) ? JSON.parse(fs.readFileSync(RESULTS_PATH, "utf8")) : [];
history.push({
  ranAt: new Date().toISOString(),
  temperature: TEMPERATURE,
  passed: passedCount,
  total: results.length,
  pct: Number(pct),
  durationSec: Number(totalSec),
  byBucket,
  failed,
});
fs.writeFileSync(RESULTS_PATH, JSON.stringify(history, null, 2));
