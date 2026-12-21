#!/usr/bin/env node
/**
 * 60-Site Multi-Archetype Benchmark Runner for /api/launch/roast (Landing Page 5-Second Audit)
 * Follows app-ai-prompt-iterator deterministic ratchet protocol with 9 automated judges + baseline diffing.
 *
 * Usage:
 *   set -a && source .env.local && set +a
 *   node scripts/eval-landing-audit.mjs [https://indiehackers.cv] [--concurrency=8] [--save] [--baseline=benchmarks/landing-audit/xxx.json]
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
const baselineArg = args.find((a) => a.startsWith("--baseline="))?.slice(11);
const concurrency = Math.max(
  1,
  Math.min(12, Number(args.find((a) => a.startsWith("--concurrency="))?.slice(14) || 8))
);
const cronSecret = process.env.CRON_SECRET?.trim();

if (!cronSecret) {
  console.error("Missing CRON_SECRET env var. Run: set -a && source .env.local && set +a");
  process.exit(1);
}

// 60 real, diverse websites across 4 archetypes (30 zh + 30 en)
const SITES = [
  // === 1. SaaS & AI Dev Platforms (20: 10 zh + 10 en) ===
  { id: "01_stripe_zh", url: "https://stripe.com", locale: "zh", group: "saas", expectTypes: ["saas_product"] },
  { id: "02_linear_zh", url: "https://linear.app", locale: "zh", group: "saas", expectTypes: ["saas_product"] },
  { id: "03_cal_zh", url: "https://cal.com", locale: "zh", group: "saas", expectTypes: ["saas_product", "open_source_tool"] },
  { id: "04_plausible_zh", url: "https://plausible.io", locale: "zh", group: "saas", expectTypes: ["saas_product", "open_source_tool"] },
  { id: "05_tally_zh", url: "https://tally.so", locale: "zh", group: "saas", expectTypes: ["saas_product"] },
  { id: "06_carrd_zh", url: "https://carrd.co", locale: "zh", group: "saas", expectTypes: ["saas_product"] },
  { id: "07_indiehackers_cv_zh", url: "https://indiehackers.cv", locale: "zh", group: "saas", expectTypes: ["saas_product"] },
  { id: "08_cursor_zh", url: "https://cursor.com", locale: "zh", group: "saas", expectTypes: ["saas_product", "mobile_app"] },
  { id: "09_supabase_zh", url: "https://supabase.com", locale: "zh", group: "saas", expectTypes: ["saas_product", "open_source_tool"] },
  { id: "10_resend_zh", url: "https://resend.com", locale: "zh", group: "saas", expectTypes: ["saas_product"] },

  { id: "11_posthog_en", url: "https://posthog.com", locale: "en", group: "saas", expectTypes: ["saas_product", "open_source_tool"] },
  { id: "12_dub_en", url: "https://dub.co", locale: "en", group: "saas", expectTypes: ["saas_product", "open_source_tool"] },
  { id: "13_buttondown_en", url: "https://buttondown.com", locale: "en", group: "saas", expectTypes: ["saas_product"] },
  { id: "14_gumroad_en", url: "https://gumroad.com", locale: "en", group: "saas", expectTypes: ["saas_product"] },
  { id: "15_paddle_en", url: "https://www.paddle.com", locale: "en", group: "saas", expectTypes: ["saas_product"] },
  { id: "16_creem_en", url: "https://www.creem.io", locale: "en", group: "saas", expectTypes: ["saas_product"] },
  { id: "17_clerk_en", url: "https://clerk.com", locale: "en", group: "saas", expectTypes: ["saas_product"] },
  { id: "18_neon_en", url: "https://neon.tech", locale: "en", group: "saas", expectTypes: ["saas_product"] },
  { id: "19_railway_en", url: "https://railway.com", locale: "en", group: "saas", expectTypes: ["saas_product"] },
  { id: "20_senja_en", url: "https://senja.io", locale: "en", group: "saas", expectTypes: ["saas_product"] },

  // === 2. Personal Portfolios & Tech Blogs (15: 8 zh + 7 en) ===
  { id: "21_talljack_zh", url: "https://talljack.me", locale: "zh", group: "portfolio", expectTypes: ["portfolio_blog"] },
  { id: "22_levelsio_zh", url: "https://levels.io", locale: "zh", group: "portfolio", expectTypes: ["portfolio_blog"] },
  { id: "23_leerob_zh", url: "https://leerob.com", locale: "zh", group: "portfolio", expectTypes: ["portfolio_blog"] },
  { id: "24_antfu_zh", url: "https://antfu.me", locale: "zh", group: "portfolio", expectTypes: ["portfolio_blog"] },
  { id: "25_ruanyifeng_zh", url: "https://www.ruanyifeng.com/blog/", locale: "zh", group: "portfolio", expectTypes: ["portfolio_blog"] },
  { id: "26_rauchg_zh", url: "https://rauchg.com", locale: "zh", group: "portfolio", expectTypes: ["portfolio_blog"] },
  { id: "27_mitchellh_zh", url: "https://mitchellh.com", locale: "zh", group: "portfolio", expectTypes: ["portfolio_blog"] },
  { id: "28_jvns_zh", url: "https://jvns.ca", locale: "zh", group: "portfolio", expectTypes: ["portfolio_blog"] },

  { id: "29_talljack_en", url: "https://talljack.me", locale: "en", group: "portfolio", expectTypes: ["portfolio_blog"] },
  { id: "30_overreacted_en", url: "https://overreacted.io", locale: "en", group: "portfolio", expectTypes: ["portfolio_blog"] },
  { id: "31_simonwillison_en", url: "https://simonwillison.net", locale: "en", group: "portfolio", expectTypes: ["portfolio_blog"] },
  { id: "32_paulgraham_en", url: "https://paulgraham.com", locale: "en", group: "portfolio", expectTypes: ["portfolio_blog"] },
  { id: "33_marclou_en", url: "https://marclou.com", locale: "en", group: "portfolio", expectTypes: ["portfolio_blog"] },
  { id: "34_joshwcomeau_en", url: "https://www.joshwcomeau.com", locale: "en", group: "portfolio", expectTypes: ["portfolio_blog"] },
  { id: "35_kentcdodds_en", url: "https://kentcdodds.com", locale: "en", group: "portfolio", expectTypes: ["portfolio_blog"] },

  // === 3. Open-Source & Free Dev Tools (13: 6 zh + 7 en) ===
  { id: "36_tailwind_zh", url: "https://tailwindcss.com", locale: "zh", group: "oss", expectTypes: ["open_source_tool", "saas_product"] },
  { id: "37_shadcn_zh", url: "https://ui.shadcn.com", locale: "zh", group: "oss", expectTypes: ["open_source_tool"] },
  { id: "38_vite_zh", url: "https://vite.dev", locale: "zh", group: "oss", expectTypes: ["open_source_tool"] },
  { id: "39_astro_zh", url: "https://astro.build", locale: "zh", group: "oss", expectTypes: ["open_source_tool"] },
  { id: "40_hono_zh", url: "https://hono.dev", locale: "zh", group: "oss", expectTypes: ["open_source_tool"] },
  { id: "41_tauri_zh", url: "https://v2.tauri.app", locale: "zh", group: "oss", expectTypes: ["open_source_tool"] },

  { id: "42_bun_en", url: "https://bun.sh", locale: "en", group: "oss", expectTypes: ["open_source_tool"] },
  { id: "43_deno_en", url: "https://deno.com", locale: "en", group: "oss", expectTypes: ["open_source_tool", "saas_product"] },
  { id: "44_excalidraw_en", url: "https://excalidraw.com", locale: "en", group: "oss", expectTypes: ["open_source_tool", "saas_product"] },
  { id: "45_ollama_en", url: "https://ollama.com", locale: "en", group: "oss", expectTypes: ["open_source_tool", "mobile_app", "saas_product"] },
  { id: "46_biome_en", url: "https://biomejs.dev", locale: "en", group: "oss", expectTypes: ["open_source_tool"] },
  { id: "47_drizzle_en", url: "https://orm.drizzle.team", locale: "en", group: "oss", expectTypes: ["open_source_tool"] },
  { id: "48_umami_en", url: "https://umami.is", locale: "en", group: "oss", expectTypes: ["open_source_tool", "saas_product"] },

  // === 4. Native Mobile & Desktop Apps (12: 6 zh + 6 en) ===
  { id: "49_obsidian_zh", url: "https://obsidian.md", locale: "zh", group: "app", expectTypes: ["mobile_app", "saas_product"] },
  { id: "50_cleanshot_zh", url: "https://cleanshot.com", locale: "zh", group: "app", expectTypes: ["mobile_app"] },
  { id: "51_bear_zh", url: "https://bear.app", locale: "zh", group: "app", expectTypes: ["mobile_app"] },
  { id: "52_raycast_zh", url: "https://raycast.com", locale: "zh", group: "app", expectTypes: ["mobile_app", "saas_product"] },
  { id: "53_arc_zh", url: "https://arc.net", locale: "zh", group: "app", expectTypes: ["mobile_app"] },
  { id: "54_screenstudio_zh", url: "https://screen.studio", locale: "zh", group: "app", expectTypes: ["mobile_app"] },

  { id: "55_things_en", url: "https://culturedcode.com/things/", locale: "en", group: "app", expectTypes: ["mobile_app"] },
  { id: "56_craft_en", url: "https://www.craft.do", locale: "en", group: "app", expectTypes: ["mobile_app", "saas_product"] },
  { id: "57_zed_en", url: "https://zed.dev", locale: "en", group: "app", expectTypes: ["mobile_app", "open_source_tool"] },
  { id: "58_warp_en", url: "https://www.warp.dev", locale: "en", group: "app", expectTypes: ["mobile_app", "saas_product"] },
  { id: "59_todoist_en", url: "https://todoist.com", locale: "en", group: "app", expectTypes: ["mobile_app", "saas_product"] },
  { id: "60_iawriter_en", url: "https://ia.net/writer", locale: "en", group: "app", expectTypes: ["mobile_app"] },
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

function evaluate9Judges(item, resStatus, data, latencyMs) {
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

  // J1: Schema & Provider Validity (must be real LLM, not heuristic fallback)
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

  // J2: UI Length Budget (verdict <= 58 zh chars / <= 30 en words, no 1) 2) 3) list)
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

  // J3: Locale Consistency + No Bilingual Angle Slash
  if (isZh) {
    if (!hasCjk(r.verdict)) {
      fail("J3_locale_lock", "zh verdict has no Chinese characters");
    }
    for (const [i, rw] of (r.heroRewrites || []).entries()) {
      if (!hasCjk(rw.headline) || !hasCjk(rw.subheadline)) {
        fail("J3_locale_lock", `zh heroRewrites[${i}] non-ZH headline or subheadline`);
      }
      if (/[A-Za-z]+\s*\/\s*[\u4e00-\u9fff]/.test(rw.angle || "")) {
        fail("J3_locale_lock", `zh heroRewrites[${i}] bilingual slash angle: ${rw.angle}`);
      }
    }
  } else {
    const enBlob = [
      r.verdict,
      r.fiveSecondSummary,
      ...(r.heroRewrites || []).map((x) => `${x.angle} ${x.headline} ${x.subheadline}`),
    ].join(" ");
    if (hasCjk(enBlob)) {
      fail("J3_locale_lock", "en report leaked Chinese characters");
    }
  }

  // J4: Signal-Fact Grounding & Zero Raw Field Leaks
  const sig = r.detectedSignals || {};
  const gapIssues = (r.trustGaps || []).map((g) => g.issue || "").join(" ");
  const textBlob = JSON.stringify({
    v: r.verdict,
    s: r.fiveSecondSummary,
    g: r.trustGaps,
    p: r.pricingAdvice,
    q: r.quickWins,
  });
  if (/\b(?:visualImgCount|videoCount|totalImgCount|hasNewsletter|detectedSignals|thinHtml)\b/i.test(textBlob)) {
    fail("J4_signal_grounding", "leaked internal field name in output");
  }
  if (
    item.group === "portfolio" &&
    /(退款政策|退款保障|refund policy|money-back|不是产品落地页|并非产品落地页|找不到任何可购买|nothing to buy)/i.test(
      `${r.verdict} ${gapIssues}`
    )
  ) {
    fail("J4_signal_grounding", "forced SaaS checkout framing onto portfolio_blog");
  }
  if (
    sig.hasNewsletter &&
    /(无邮件订阅|没有邮件订阅|缺少邮件订阅|no newsletter|missing newsletter)/i.test(gapIssues)
  ) {
    fail("J4_signal_grounding", "contradicts detectedSignals.hasNewsletter=true");
  }
  if (
    item.url.includes("talljack.me") &&
    /KeyBox[^。.\n]{0,25}200\+?\s*Stars/i.test(textBlob)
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

  // J8: Page Archetype Accuracy
  if (Array.isArray(item.expectTypes) && !item.expectTypes.includes(r.pageType)) {
    fail("J8_archetype_accuracy", `pageType=${r.pageType} (expected ${item.expectTypes.join("|")})`);
  }

  return fails;
}

async function runCase(item) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const t0 = Date.now();
    try {
      const res = await fetch(`${baseUrl}/api/launch/roast`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${cronSecret}`,
        },
        body: JSON.stringify({ url: item.url, locale: item.locale }),
        signal: AbortSignal.timeout(40000),
      });
      const data = await res.json().catch(() => ({}));
      const latencyMs = Date.now() - t0;
      const fails = evaluate9Judges(item, res.status, data, latencyMs);
      return {
        id: item.id,
        url: item.url,
        locale: item.locale,
        group: item.group,
        status: res.status,
        latencyMs,
        passed: Object.keys(fails).length === 0,
        fails,
        pageType: data?.report?.pageType ?? null,
        score: data?.report?.clarityScore ?? null,
        thinHtml: data?.report?.thinHtml ?? null,
        hasOgImage: Boolean(data?.report?.ogImage),
        verdict: data?.report?.verdict ?? null,
        signals: data?.report?.detectedSignals ?? null,
      };
    } catch (err) {
      if (attempt === 1) {
        return {
          id: item.id,
          url: item.url,
          locale: item.locale,
          group: item.group,
          status: 0,
          latencyMs: Date.now() - t0,
          passed: false,
          fails: { J1_schema_valid: String(err) },
          pageType: null,
          score: null,
          thinHtml: null,
          hasOgImage: false,
          verdict: null,
          signals: null,
        };
      }
      await new Promise((r) => setTimeout(r, 1200));
    }
  }
}

async function main() {
  const startedAt = Date.now();
  const results = new Array(SITES.length);
  let nextIdx = 0;

  async function worker() {
    while (nextIdx < SITES.length) {
      const i = nextIdx++;
      const res = await runCase(SITES[i]);
      results[i] = res;
      const icon = res.passed ? "✓" : "✗";
      const failTags = res.passed ? "" : ` [${Object.keys(res.fails).join(",")}]`;
      console.log(
        `${icon} ${res.id.padEnd(22)} [${(res.pageType || "-").padEnd(16)}] score=${String(res.score ?? "-").padStart(2)} ${(res.latencyMs / 1000).toFixed(1)}s${failTags}`
      );
      if (!res.passed) {
        for (const [k, v] of Object.entries(res.fails)) {
          console.log(`   ↳ ${k}: ${v}`);
        }
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));

  const wallMs = Date.now() - startedAt;
  const passed = results.filter((r) => r.passed).length;
  const avgLatencyMs = Math.round(
    results.reduce((sum, r) => sum + r.latencyMs, 0) / results.length
  );

  // J9: Aggregate Score Spread Check (unique scores >= 10, max cluster share <= 35%)
  const validScores = results.map((r) => r.score).filter((s) => typeof s === "number");
  const scoreHist = {};
  for (const s of validScores) scoreHist[s] = (scoreHist[s] || 0) + 1;
  const uniqueScores = Object.keys(scoreHist).length;
  const maxCluster = Math.max(0, ...Object.values(scoreHist));
  const maxClusterPct = validScores.length ? Number(((maxCluster / validScores.length) * 100).toFixed(1)) : 0;

  const failCounts = {};
  for (const r of results) {
    for (const k of Object.keys(r.fails)) {
      failCounts[k] = (failCounts[k] || 0) + 1;
    }
  }

  const groupSummary = {};
  for (const r of results) {
    groupSummary[r.group] = groupSummary[r.group] || { total: 0, passed: 0 };
    groupSummary[r.group].total++;
    if (r.passed) groupSummary[r.group].passed++;
  }

  console.log("\n=== 60-Site Multi-Archetype Landing Audit Benchmark ===");
  console.log(
    `Passed: ${passed}/${results.length} (${((passed / results.length) * 100).toFixed(1)}%) | Avg latency: ${(avgLatencyMs / 1000).toFixed(1)}s | Wall: ${(wallMs / 1000).toFixed(1)}s`
  );
  console.log("By Group:", JSON.stringify(groupSummary));
  console.log(`Score Spread (J9): unique=${uniqueScores}, min=${Math.min(...validScores)}, max=${Math.max(...validScores)}, maxCluster=${maxCluster} (${maxClusterPct}%)`);
  console.log("Failure Breakdown:", JSON.stringify(failCounts));

  if (baselineArg && fs.existsSync(path.resolve(rootDir, baselineArg))) {
    const base = JSON.parse(fs.readFileSync(path.resolve(rootDir, baselineArg), "utf8"));
    const deltaPass = passed - (base.passed || 0);
    console.log(
      `Diff vs Baseline (${baselineArg}): ${deltaPass >= 0 ? "+" : ""}${deltaPass} passed (${base.passRate}% -> ${((passed / results.length) * 100).toFixed(1)}%)`
    );
  }

  const summary = {
    timestamp: new Date().toISOString(),
    baseUrl,
    total: results.length,
    passed,
    passRate: Number(((passed / results.length) * 100).toFixed(1)),
    avgLatencyMs,
    wallMs,
    groupSummary,
    scoreSpread: {
      uniqueScores,
      min: Math.min(...validScores),
      max: Math.max(...validScores),
      maxCluster,
      maxClusterPct,
      histogram: scoreHist,
    },
    failCounts,
    results,
  };

  if (shouldSave) {
    fs.mkdirSync(benchDir, { recursive: true });
    const dateTag = new Date().toISOString().slice(0, 10);
    const outPath = path.join(benchDir, `${dateTag}-60sites-baseline.json`);
    fs.writeFileSync(outPath, JSON.stringify(summary, null, 2));
    console.log(`Saved benchmark baseline to ${outPath}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
