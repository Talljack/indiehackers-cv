#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const ENV_PATH = path.join(ROOT, ".env.local");
const DATASET_PATH = path.join(ROOT, "benchmarks/toolkit-curator/dataset.json");
const RESULTS_PATH = path.join(ROOT, "benchmarks/toolkit-curator/results.json");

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

const ENTERPRISE_ORG_RE =
  /github\.com\/(ibm|intuit|salesforce|oracle|sap|slackapi|aws|microsoft|google|google-cloud|azure|meta|facebook)\//i;
const AWESOME_OR_NOISE_RE =
  /\b(awesome[- ]|leetcode|interview[- ]prep|dotfiles|minecraft|solana|memecoin|crack|bypass|blackhat|tutorial|todo[- ]app)\b/i;
const VALID_CATEGORIES = new Set(["skills", "design", "ai_cost", "ios", "global", "ops_risk"]);
const CJK_RE = /[\u4e00-\u9fff]/;

async function judgeSingleCandidate(tc) {
  const c = tc.candidate;
  const blob = `${c.name} ${c.url} ${c.description}`;

  // Stage 1: Deterministic pre-filters (same as toolkit-curator.ts)
  let preReject = null;
  if (ENTERPRISE_ORG_RE.test(c.url)) {
    preReject = "enterprise_org_blocked";
  } else if ((c.stars || 0) < 350) {
    preReject = `low_stars (${c.stars || 0} < 350)`;
  } else if (AWESOME_OR_NOISE_RE.test(blob)) {
    preReject = "awesome_or_noise_blocked";
  }

  if (preReject) {
    const passed = tc.expectPass === false;
    return {
      id: tc.id,
      bucket: tc.bucket,
      expectPass: tc.expectPass,
      actualPass: false,
      stage: "pre-filter",
      reason: preReject,
      passed,
      failures: passed ? [] : [`false_negative_prefilter: ${preReject}`],
    };
  }

  // Stage 2: DeepSeek admission + bilingual structuring
  const prompt = `You are the strict Indie Hacker Toolkit Curator for indiehackers.cv.
Evaluate whether this single candidate tool should be ADMITTED into our high-signal solo indie developer toolkit.

ADMISSION RULES (STRICT):
- ACCEPT ONLY genuinely practical, production-usable tools/libraries/Agent Skills/MCP servers/UI kits/iOS libs/AI cost gateways/analytics/uptime monitors that a solo indie hacker can directly integrate into a Web SaaS or iOS app.
- REJECT: enterprise-only corp SDKs (IBM/SAP/Oracle/QuickBooks/Salesforce), link-only "awesome-*" lists, personal dotfiles, tutorials/demos, academic/bioinformatics/kernel C drivers, crypto bots, game mods, pirated/bypass tools, empty README promo repos selling closed-source templates.

Candidate:
- Name: ${c.name}
- URL: ${c.url}
- Stars: ${c.stars}
- Description: ${c.description}

Return ONLY valid JSON:
{
  "accept": true,
  "rejectReason": "",
  "category": "skills|design|ai_cost|ios|global|ops_risk",
  "displayName": "Short clean name",
  "badgeEn": "2-3 words",
  "badgeZh": "4-8字标签",
  "summaryEn": "1 crisp sentence",
  "summaryZh": "1句接地气中文介绍",
  "whenToUseEn": "1 actionable sentence",
  "whenToUseZh": "1句实战建议"
}`;

  const t0 = Date.now();
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      model: "deepseek-chat",
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: "Output strictly valid JSON only." },
        { role: "user", content: prompt },
      ],
    }),
    signal: AbortSignal.timeout(25000),
  });
  const ms = Date.now() - t0;
  if (!res.ok) {
    return { id: tc.id, bucket: tc.bucket, expectPass: tc.expectPass, actualPass: false, ms, passed: false, failures: [`http_${res.status}`] };
  }
  const data = await res.json();
  const raw = data.choices?.[0]?.message?.content?.trim() || "";
  const ai = JSON.parse(raw.replace(/^```json\s*/i, "").replace(/\s*```$/i, "").trim());

  const actualPass = Boolean(ai.accept);
  const failures = [];
  if (actualPass !== tc.expectPass) {
    failures.push(`admission_accuracy: expected=${tc.expectPass} actual=${actualPass} (reason=${ai.rejectReason || "none"})`);
  }
  if (tc.expectPass && actualPass) {
    if (!VALID_CATEGORIES.has(ai.category)) failures.push(`invalid_category: ${ai.category}`);
    if (!CJK_RE.test(String(ai.summaryZh || "")) || !CJK_RE.test(String(ai.whenToUseZh || ""))) {
      failures.push("missing_zh_bilingual");
    }
    if (!String(ai.summaryEn || "").trim() || !String(ai.displayName || "").trim()) {
      failures.push("missing_en_fields");
    }
  }

  return {
    id: tc.id,
    bucket: tc.bucket,
    expectPass: tc.expectPass,
    actualPass,
    category: ai.category,
    ms,
    passed: failures.length === 0,
    failures,
  };
}

async function runPool(items, concurrency, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      while (i < items.length) {
        const idx = i++;
        out[idx] = await fn(items[idx]);
      }
    })
  );
  return out;
}

const dataset = JSON.parse(fs.readFileSync(DATASET_PATH, "utf8"));
const t0 = Date.now();
console.log(`Running toolkit-curator benchmark: ${dataset.length} cases (concurrency=10)...`);
const results = await runPool(dataset, 10, judgeSingleCandidate);
const sec = ((Date.now() - t0) / 1000).toFixed(1);
const passCount = results.filter((r) => r.passed).length;
const pct = ((passCount / results.length) * 100).toFixed(1);

const byBucket = {};
for (const r of results) {
  byBucket[r.bucket] ??= { pass: 0, total: 0 };
  byBucket[r.bucket].total += 1;
  if (r.passed) byBucket[r.bucket].pass += 1;
}

console.log(`\n=== TOOLKIT SCORE: ${passCount}/${results.length} (${pct}%) in ${sec}s ===`);
for (const [b, s] of Object.entries(byBucket)) {
  console.log(`  - ${b}: ${s.pass}/${s.total}`);
}
const failed = results.filter((r) => !r.passed);
if (failed.length > 0) {
  console.log(`\nFailed toolkit cases (${failed.length}):`);
  for (const f of failed) {
    console.log(`  [FAIL] ${f.id} (${f.bucket}): ${f.failures.join(" | ")}`);
  }
}

const history = fs.existsSync(RESULTS_PATH) ? JSON.parse(fs.readFileSync(RESULTS_PATH, "utf8")) : [];
history.push({ ranAt: new Date().toISOString(), passed: passCount, total: results.length, pct: Number(pct), durationSec: Number(sec), byBucket, failed });
fs.writeFileSync(RESULTS_PATH, JSON.stringify(history, null, 2));
