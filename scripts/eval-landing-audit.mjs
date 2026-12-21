#!/usr/bin/env node
/**
 * 30-Site Concurrent Benchmark Runner for /api/launch/roast (Landing Page 5-Second Audit)
 * Follows app-ai-prompt-iterator 7-judge deterministic ratchet protocol.
 *
 * Usage:
 *   set -a && source .env.local && set +a
 *   node scripts/eval-landing-audit.mjs [https://indiehackers.cv] [--concurrency=6] [--save]
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const benchDir = path.join(rootDir, "benchmarks/landing-audit");

const args = process.argv.slice(2);
const baseUrl = (
  args.find((a) => /^https?:\/\//.test(a)) || "https://indiehackers.cv"
).replace(/\/$/, "");
const shouldSave = args.includes("--save");
const concurrency = Math.max(
  1,
  Math.min(10, Number(args.find((a) => a.startsWith("--concurrency="))?.slice(14) || 6))
);
const cronSecret = process.env.CRON_SECRET?.trim();

if (!cronSecret) {
  console.error("Missing CRON_SECRET env var. Run: set -a && source .env.local && set +a");
  process.exit(1);
}

// 30 real diverse indie / SaaS / developer / AI websites (15 zh + 15 en)
const SITES = [
  // 15 ZH cases
  { id: "01_plausible_zh", url: "https://plausible.io", locale: "zh" },
  { id: "02_tally_zh", url: "https://tally.so", locale: "zh" },
  { id: "03_carrd_zh", url: "https://carrd.co", locale: "zh" },
  { id: "04_indiehackers_cv_zh", url: "https://indiehackers.cv", locale: "zh" },
  { id: "05_buttondown_zh", url: "https://buttondown.com", locale: "zh" },
  { id: "06_umami_zh", url: "https://umami.is", locale: "zh" },
  { id: "07_resend_zh", url: "https://resend.com", locale: "zh" },
  { id: "08_supabase_zh", url: "https://supabase.com", locale: "zh" },
  { id: "09_lemonsqueezy_zh", url: "https://www.lemonsqueezy.com", locale: "zh" },
  { id: "10_creem_zh", url: "https://www.creem.io", locale: "zh" },
  { id: "11_posthog_zh", url: "https://posthog.com", locale: "zh" },
  { id: "12_dub_zh", url: "https://dub.co", locale: "zh" },
  { id: "13_cal_zh", url: "https://cal.com", locale: "zh" },
  { id: "14_linear_zh", url: "https://linear.app", locale: "zh" },
  { id: "15_raycast_zh", url: "https://raycast.com", locale: "zh" },
  // 15 EN cases
  { id: "16_plausible_en", url: "https://plausible.io", locale: "en" },
  { id: "17_tally_en", url: "https://tally.so", locale: "en" },
  { id: "18_carrd_en", url: "https://carrd.co", locale: "en" },
  { id: "19_indiehackers_cv_en", url: "https://indiehackers.cv", locale: "en" },
  { id: "20_buttondown_en", url: "https://buttondown.com", locale: "en" },
  { id: "21_umami_en", url: "https://umami.is", locale: "en" },
  { id: "22_resend_en", url: "https://resend.com", locale: "en" },
  { id: "23_supabase_en", url: "https://supabase.com", locale: "en" },
  { id: "24_posthog_en", url: "https://posthog.com", locale: "en" },
  { id: "25_dub_en", url: "https://dub.co", locale: "en" },
  { id: "26_screenstudio_en", url: "https://screen.studio", locale: "en" },
  { id: "27_senja_en", url: "https://senja.io", locale: "en" },
  { id: "28_fathom_en", url: "https://usefathom.com", locale: "en" },
  { id: "29_polar_en", url: "https://polar.sh", locale: "en" },
  { id: "30_vercel_en", url: "https://vercel.com", locale: "en" },
  { id: "31_talljack_me_zh", url: "https://talljack.me", locale: "zh", expectPageType: "portfolio_blog" },
  { id: "32_talljack_me_en", url: "https://talljack.me", locale: "en", expectPageType: "portfolio_blog" },
];

const CLICHE_RE =
  /^(?:总体来看|综上所述|总而言之|值得注意的是|Overall|In conclusion|Great job)[，,！!。\s]/i;
const NUMBERED_VERDICT_RE = /(?:^|\s)[1-3][)）\.、]/;

function countWords(s) {
  return String(s || "").trim().split(/\s+/).filter(Boolean).length;
}

function hasCjk(s) {
  return /[\u4e00-\u9fff]/.test(String(s || ""));
}

function evaluate7Judges(item, resStatus, data, latencyMs) {
  const fails = {};
  const fail = (id, msg) => {
    fails[id] = fails[id] ? `${fails[id]}; ${msg}` : msg;
  };

  if (resStatus !== 200 || !data?.ok || !data?.report) {
    fail("J1_schema_valid", `HTTP ${resStatus}: ${data?.error || "missing report"}`);
    return fails;
  }

  const r = data.report;
  const isZh = item.locale === "zh";

  // J1: Schema & Provider Validity (must be real LLM, not fallback)
  if (data.provider !== "deepseek") {
    fail("J1_schema_valid", `provider=${data.provider} (expected deepseek)`);
  }
  if (
    typeof r.clarityScore !== "number" ||
    !r.verdict ||
    !r.fiveSecondSummary ||
    !Array.isArray(r.heroRewrites) ||
    r.heroRewrites.length !== 3 ||
    !Array.isArray(r.trustGaps) ||
    r.trustGaps.length < 2 ||
    !Array.isArray(r.quickWins) ||
    r.quickWins.length !== 3 ||
    !r.pricingAdvice
  ) {
    fail(
      "J1_schema_valid",
      `incomplete fields (rewrites=${r.heroRewrites?.length}, gaps=${r.trustGaps?.length}, wins=${r.quickWins?.length})`
    );
  }

  // J2: UI Length Budget (verdict <= 55 zh chars / <= 28 en words, no 1) 2) 3) list)
  if (NUMBERED_VERDICT_RE.test(r.verdict || "")) {
    fail("J2_length_budget", `verdict has numbered list: "${String(r.verdict).slice(0, 60)}"`);
  }
  if (isZh) {
    if ((r.verdict || "").length > 58) {
      fail("J2_length_budget", `zh verdict too long (${r.verdict.length} > 58)`);
    }
    if ((r.fiveSecondSummary || "").length > 95) {
      fail("J2_length_budget", `zh summary too long (${r.fiveSecondSummary.length} > 95)`);
    }
  } else {
    const vWords = countWords(r.verdict);
    if (vWords > 30) {
      fail("J2_length_budget", `en verdict too long (${vWords}w > 30w)`);
    }
    const sWords = countWords(r.fiveSecondSummary);
    if (sWords > 42) {
      fail("J2_length_budget", `en summary too long (${sWords}w > 42w)`);
    }
  }

  // J3: Locale Consistency (ZH must have CJK in verdict & all 3 hero headlines; EN must have zero CJK)
  if (isZh) {
    if (!hasCjk(r.verdict)) {
      fail("J3_locale_lock", "zh verdict has no Chinese characters");
    }
    for (const [i, rw] of (r.heroRewrites || []).entries()) {
      if (!hasCjk(rw.headline) || !hasCjk(rw.subheadline)) {
        fail("J3_locale_lock", `zh heroRewrites[${i}] mixed/non-ZH headline or subheadline`);
      }
    }
  } else {
    const enBlob = [
      r.verdict,
      r.fiveSecondSummary,
      ...(r.heroRewrites || []).map((x) => `${x.headline} ${x.subheadline}`),
    ].join(" ");
    if (hasCjk(enBlob)) {
      fail("J3_locale_lock", "en report leaked Chinese characters");
    }
  }

  // J4: Signal-Fact Grounding (never claim "完全没有社会证明/FAQ" when detectedSignals is true)
  const sig = r.detectedSignals || {};
  const gapIssues = (r.trustGaps || []).map((g) => g.issue || "").join(" ");
  if (item.expectPageType && r.pageType !== item.expectPageType) {
    fail("J4_signal_grounding", `pageType=${r.pageType} (expected ${item.expectPageType})`);
  }
  if (
    item.expectPageType === "portfolio_blog" &&
    /(退款政策|退款保障|refund policy|money-back)/i.test(gapIssues)
  ) {
    fail("J4_signal_grounding", "forced SaaS refund policy onto portfolio_blog");
  }
  if (
    sig.hasNewsletter &&
    /(无邮件订阅|没有邮件订阅|缺少邮件订阅|no newsletter|missing newsletter)/i.test(gapIssues)
  ) {
    fail("J4_signal_grounding", "contradicts detectedSignals.hasNewsletter=true");
  }
  if (
    item.url.includes("talljack.me") &&
    /KeyBox[^。.\n]{0,25}200\+?\s*Stars/i.test(
      JSON.stringify([r.trustGaps, r.heroRewrites, r.quickWins])
    )
  ) {
    fail("J4_signal_grounding", "misattributed EchoType 200+ Stars to KeyBox");
  }
  if (
    sig.hasSocialProof &&
    /(完全没有(?:社会证明|用户背书|客户)|zero social proof|no social proof at all)/i.test(gapIssues)
  ) {
    fail("J4_signal_grounding", "contradicts detectedSignals.hasSocialProof=true");
  }
  if (
    sig.hasFaq &&
    /(完全没有\s*FAQ|缺少\s*FAQ|missing faq|no faq)/i.test(gapIssues)
  ) {
    fail("J4_signal_grounding", "contradicts detectedSignals.hasFaq=true");
  }

  // J5: Cliché Banlist
  if (CLICHE_RE.test(r.verdict || "") || CLICHE_RE.test(r.fiveSecondSummary || "")) {
    fail("J5_cliche_ban", "robotic cliché opener detected");
  }

  // J6: Score Calibration (reasonable range 25..95)
  if (r.clarityScore < 25 || r.clarityScore > 95) {
    fail("J6_score_calibration", `extreme score=${r.clarityScore}`);
  }

  // J7: Latency SLA (< 25s)
  if (latencyMs > 25000) {
    fail("J7_latency_sla", `slow latency=${latencyMs}ms`);
  }

  return fails;
}

async function runCase(item) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const t0 = Date.now();
    try {
      const res = await fetch(`${baseUrl}/api/launch/roast`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${cronSecret}`,
        },
        body: JSON.stringify({ url: item.url, locale: item.locale }),
        signal: AbortSignal.timeout(35000),
      });
      const data = await res.json().catch(() => ({}));
      const latencyMs = Date.now() - t0;
      const fails = evaluate7Judges(item, res.status, data, latencyMs);
      return {
        id: item.id,
        url: item.url,
        locale: item.locale,
        status: res.status,
        latencyMs,
        passed: Object.keys(fails).length === 0,
        fails,
        score: data?.report?.clarityScore ?? null,
        verdict: data?.report?.verdict ?? null,
        signals: data?.report?.detectedSignals ?? null,
      };
    } catch (err) {
      if (attempt === 2) {
        return {
          id: item.id,
          url: item.url,
          locale: item.locale,
          status: 0,
          latencyMs: Date.now() - t0,
          passed: false,
          fails: { J1_schema_valid: String(err) },
          score: null,
          verdict: null,
          signals: null,
        };
      }
      await new Promise((r) => setTimeout(r, (attempt + 1) * 1000));
    }
  }
}

async function main() {
  const startedAt = Date.now();
  const results = new Array(SITES.length);
  let cursor = 0;

  async function worker() {
    while (cursor < SITES.length) {
      const idx = cursor++;
      results[idx] = await runCase(SITES[idx]);
      const r = results[idx];
      const mark = r.passed ? "✓" : "✗";
      const failStr = r.passed ? "" : ` [${Object.keys(r.fails).join(", ")}]`;
      console.log(
        `${mark} ${r.id.padEnd(22)} score=${String(r.score ?? "-").padStart(2)} ${(r.latencyMs / 1000).toFixed(1)}s${failStr}`
      );
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));

  const passedCount = results.filter((r) => r.passed).length;
  const passRate = ((passedCount / results.length) * 100).toFixed(1);
  const avgLatencyMs = Math.round(
    results.reduce((acc, r) => acc + r.latencyMs, 0) / results.length
  );

  const judgeFailCounts = {};
  for (const r of results) {
    for (const [k, v] of Object.entries(r.fails)) {
      judgeFailCounts[k] = (judgeFailCounts[k] || 0) + 1;
      if (!r.passed) {
        console.log(`   ↳ ${r.id} · ${k}: ${v}`);
      }
    }
  }

  console.log("\n=== 30-Site Landing Audit Benchmark Summary ===");
  console.log(
    `Passed: ${passedCount}/${results.length} (${passRate}%) | Avg latency: ${(avgLatencyMs / 1000).toFixed(1)}s | Wall time: ${((Date.now() - startedAt) / 1000).toFixed(1)}s`
  );
  console.log("Failure breakdown:", JSON.stringify(judgeFailCounts));

  if (shouldSave) {
    fs.mkdirSync(benchDir, { recursive: true });
    const outPath = path.join(
      benchDir,
      `${new Date().toISOString().slice(0, 10)}-30sites.json`
    );
    fs.writeFileSync(
      outPath,
      JSON.stringify(
        {
          date: new Date().toISOString(),
          baseUrl,
          total: results.length,
          passed: passedCount,
          passRate: Number(passRate),
          avgLatencyMs,
          judgeFailCounts,
          results,
        },
        null,
        2
      )
    );
    console.log(`Saved benchmark report to ${outPath}`);
  }

  if (passedCount / results.length < 0.9) {
    process.exitCode = 1;
  }
}

void main();
