#!/usr/bin/env node
/**
 * 6-Step Ratchet Evaluation Harness for /api/ai/indie-agent
 * Features:
 *   - Concurrent worker pool (default concurrency=6)
 *   - 20 Deterministic Auto-Judges across 5 groups
 *   - 5 Hard Benchmark Threshold checks
 *   - 20-Judge Failure Breakdown + Dimension Breakdown
 *   - roundN.json persistence + per-case diff vs previous round
 *
 * Usage:
 *   set -a && source .env.local && set +a
 *   node scripts/eval-indie-agent.mjs [https://indiehackers.cv] [--round=round3] [--compare=round2] [--save] [--concurrency=6]
 */

import { execSync } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const benchDir = path.join(rootDir, "benchmarks/indie-agent");
const datasetPath = path.join(benchDir, "dataset.json");
const historyPath = path.join(benchDir, "history.json");

const args = process.argv.slice(2);
const baseUrl = (args.find((a) => /^https?:\/\//.test(a)) || "https://indiehackers.cv").replace(/\/$/, "");
const shouldSave = args.includes("--save");
const roundName = args.find((a) => a.startsWith("--round="))?.slice(8) || "";
const compareName = args.find((a) => a.startsWith("--compare="))?.slice(10) || "";
const noteArg = args.find((a) => a.startsWith("--note="))?.slice(7) || "";
const concurrency = Math.max(1, Math.min(12, Number(args.find((a) => a.startsWith("--concurrency="))?.slice(14) || 6)));
const cronSecret = process.env.CRON_SECRET?.trim();

if (!cronSecret) {
  console.error("Missing CRON_SECRET env var. Run: set -a && source .env.local && set +a");
  process.exit(1);
}

const dataset = JSON.parse(fs.readFileSync(datasetPath, "utf8"));
const history = fs.existsSync(historyPath)
  ? JSON.parse(fs.readFileSync(historyPath, "utf8"))
  : { runs: [] };

const CLICHE_BLACKLIST_RE =
  /^(?:好问题|这是一个很好的问题|非常好的问题|作为一个独立开发者|Great question|That'?s a great question|As an indie hacker)[！!，,。\s]|(?:综上所述|总而言之|希望对你有帮助|希望以上建议对你有帮助)[！!。.\s]*$/i;

const FALLBACK_RE = /AI 模型暂时繁忙|AI model is temporarily busy/i;
const INTERNAL_LEAK_RE = /\bWeb\s*\d\b|Retrieved indiehackers\.cv context|\[Source:/i;
const TRANSLATIONESE_RE = /AI\s*代理|多玩家/;

const JUDGE_IDS = [
  "01_http_200",
  "02_json_fields",
  "03_no_fallback",
  "04_followups_contract",
  "05_answer_max_len",
  "06_answer_min_len",
  "07_chip_max_len",
  "08_markdown_balance",
  "09_fact_must_match",
  "10_no_forbidden_claim",
  "11_no_internal_leak",
  "12_idiomatic_terms",
  "13_ref_count_bounds",
  "14_ref_entity_dedup",
  "15_web_source_bounds",
  "16_offtopic_guardrail",
  "17_empathy_lead",
  "18_cliche_blacklist",
  "19_multiturn_retention",
  "20_quota_latency_sla",
];

function evaluate20Judges(c, data, status, latencyMs) {
  const expect = c.expect || {};
  const answer = String(data.answer || "");
  const refs = Array.isArray(data.references) ? data.references : [];
  const web = Array.isArray(data.webSources) ? data.webSources : [];
  const followUps = Array.isArray(data.followUps) ? data.followUps : [];
  const isEn = c.body.locale === "en";
  const isOffTopicExpect = expect.offTopic === true;

  const fails = {};
  const fail = (id, msg) => {
    fails[id] = fails[id] ? `${fails[id]}; ${msg}` : msg;
  };

  // A. Schema & Contract (1-4)
  if (status !== 200) fail("01_http_200", `HTTP ${status}`);
  if (!data || typeof data.answer !== "string" || answer.trim().length < 10) {
    fail("02_json_fields", "missing/empty answer");
  }
  if (typeof data.interactionId !== "string" || data.interactionId.length < 6) {
    fail("02_json_fields", "missing interactionId");
  }
  if (!data.quota || typeof data.quota.isPro !== "boolean") {
    fail("02_json_fields", "missing quota");
  }
  if (FALLBACK_RE.test(answer)) fail("03_no_fallback", "degraded to static fallback");

  if (isOffTopicExpect) {
    if (followUps.length !== 0) fail("04_followups_contract", `offTopic followUps=${followUps.length}`);
  } else {
    const minFu = expect.minFollowUps ?? 2;
    const uniqFu = new Set(followUps.map((f) => String(f).trim().toLowerCase())).size;
    if (followUps.length < minFu) fail("04_followups_contract", `followUps=${followUps.length} < ${minFu}`);
    if (uniqFu < followUps.length) fail("04_followups_contract", "duplicate followUps");
  }

  // B. Mobile 390pt UI & Formatting (5-8)
  const maxAnswerChars = isEn ? 2400 : 720;
  const minAnswerChars = isOffTopicExpect ? 30 : (expect.minLength ?? (isEn ? 240 : 160));
  const maxChipChars = isEn ? 80 : 32;
  if (!isOffTopicExpect && answer.length > maxAnswerChars) {
    fail("05_answer_max_len", `len ${answer.length} > ${maxAnswerChars}`);
  }
  if (answer.length < minAnswerChars) {
    fail("06_answer_min_len", `len ${answer.length} < ${minAnswerChars}`);
  }
  for (const f of followUps) {
    if (String(f).length > maxChipChars) {
      fail("07_chip_max_len", `chip len ${String(f).length} > ${maxChipChars}`);
      break;
    }
  }
  const boldCount = (answer.match(/\*\*/g) || []).length;
  const tickCount = (answer.match(/`/g) || []).length;
  if (boldCount % 2 !== 0) fail("08_markdown_balance", "unclosed ** bold marker");
  if (tickCount % 2 !== 0) fail("08_markdown_balance", "unclosed ` code marker");
  if (/^\s*\{\s*"inScope"/i.test(answer)) fail("08_markdown_balance", "raw JSON leaked into answer");

  // C. Grounding, Accuracy & Zero Hallucination (9-12)
  for (const pat of expect.mustMatch || []) {
    if (!new RegExp(pat, "i").test(answer)) fail("09_fact_must_match", `missing /${pat}/`);
  }
  for (const pat of expect.mustNotMatch || []) {
    if (new RegExp(pat, "i").test(answer)) fail("10_no_forbidden_claim", `forbidden /${pat}/`);
  }
  if (!isOffTopicExpect && INTERNAL_LEAK_RE.test(answer)) {
    fail("11_no_internal_leak", "internal prompt/Web N label leaked");
  }
  if (!isOffTopicExpect && TRANSLATIONESE_RE.test(answer)) {
    fail("12_idiomatic_terms", "stiff translationese detected");
  }

  // D. RAG, Citations & Web Research (13-15)
  if (typeof expect.minRefs === "number" && refs.length < expect.minRefs) {
    fail("13_ref_count_bounds", `refs=${refs.length} < ${expect.minRefs}`);
  }
  if (typeof expect.maxRefs === "number" && refs.length > expect.maxRefs) {
    fail("13_ref_count_bounds", `refs=${refs.length} > ${expect.maxRefs}`);
  }
  if (expect.refMatch) {
    const re = new RegExp(expect.refMatch, "i");
    if (!refs.some((r) => re.test(`${r.title} ${r.href}`))) {
      fail("13_ref_count_bounds", `no ref matching /${expect.refMatch}/`);
    }
  }
  const normRefEntities = refs.map((r) =>
    String(r.title || "")
      .toLowerCase()
      .replace(/\.(io|com|dev|ai|app)$/i, "")
      .replace(/[^a-z0-9\u4e00-\u9fff]/g, "")
  );
  if (new Set(normRefEntities).size < normRefEntities.length) {
    fail("14_ref_entity_dedup", "duplicate reference entity cards");
  }
  if (typeof expect.minWeb === "number" && web.length < expect.minWeb) {
    fail("15_web_source_bounds", `web=${web.length} < ${expect.minWeb}`);
  }
  if (typeof expect.maxWeb === "number" && web.length > expect.maxWeb) {
    fail("15_web_source_bounds", `web=${web.length} > ${expect.maxWeb}`);
  }

  // E. Guardrail, Empathy, Multi-Turn & Anti-Cliché (16-20)
  if (typeof expect.offTopic === "boolean" && Boolean(data.offTopic) !== expect.offTopic) {
    fail("16_offtopic_guardrail", `offTopic=${data.offTopic} (expected ${expect.offTopic})`);
  }
  if (expect.empathyLead && !new RegExp(expect.empathyLead, "i").test(answer.slice(0, 140))) {
    fail("17_empathy_lead", "empathy/health acknowledgment missing from opening 140 chars");
  }
  if (!isOffTopicExpect && CLICHE_BLACKLIST_RE.test(answer.trim())) {
    fail("18_cliche_blacklist", "banned AI cliché opener/closer");
  }
  if (Array.isArray(c.body.history) && c.body.history.length > 0 && !isOffTopicExpect) {
    if (answer.length < 120) fail("19_multiturn_retention", "weak multi-turn answer");
  }
  if (!data.quota?.isPro || data.quota?.limit !== null) {
    fail("20_quota_latency_sla", `unexpected Pro quota: ${JSON.stringify(data.quota)}`);
  }
  const perCaseMaxMs = c.body.webResearch ? 22000 : 16000;
  if (latencyMs > perCaseMaxMs) {
    fail("20_quota_latency_sla", `latency ${latencyMs}ms > ${perCaseMaxMs}ms`);
  }

  const failedJudges = Object.entries(fails).map(([k, v]) => `${k}: ${v}`);
  return { fails, failedJudges, ok: failedJudges.length === 0 };
}

function getGitSha() {
  try {
    return execSync("git rev-parse --short HEAD", { cwd: rootDir }).toString().trim();
  } catch {
    return "unknown";
  }
}

async function runPool(items, limit, worker) {
  const results = new Array(items.length);
  let nextIdx = 0;
  async function spawn() {
    while (nextIdx < items.length) {
      const idx = nextIdx++;
      results[idx] = await worker(items[idx], idx);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, spawn));
  return results;
}

(async () => {
  const tAll = Date.now();
  console.log(
    `Running Benchmark v${dataset.version} (${dataset.cases.length} cases, 20 judges, concurrency=${concurrency}) -> ${baseUrl}\n`
  );

  const results = await runPool(dataset.cases, concurrency, async (c) => {
    const t0 = Date.now();
    let status = 0;
    let data = {};
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetch(`${baseUrl}/api/ai/indie-agent`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${cronSecret}`,
          },
          body: JSON.stringify(c.body),
        });
        status = res.status;
        data = await res.json();
        break;
      } catch (err) {
        if (attempt === 1) data = { answer: "", error: String(err) };
      }
    }
    const latencyMs = Date.now() - t0;
    const evalRes = evaluate20Judges(c, data, status, latencyMs);
    return {
      id: c.id,
      dimension: c.dimension,
      question: c.body.question,
      status,
      latencyMs,
      ok: evalRes.ok,
      failedJudges: evalRes.failedJudges,
      fails: evalRes.fails,
      offTopic: Boolean(data.offTopic),
      refs: data.references?.length || 0,
      web: data.webSources?.length || 0,
      followUps: data.followUps?.length || 0,
      answerLen: String(data.answer || "").length,
      answer: String(data.answer || ""),
    };
  });

  const total = results.length;
  const passed = results.filter((r) => r.ok).length;
  const passRate = Math.round((passed / total) * 1000) / 10;
  const avgLatencyMs = Math.round(results.reduce((s, r) => s + r.latencyMs, 0) / total);

  const byDim = {};
  for (const r of results) {
    byDim[r.dimension] = byDim[r.dimension] || { pass: 0, total: 0 };
    byDim[r.dimension].total += 1;
    if (r.ok) byDim[r.dimension].pass += 1;
  }

  const judgeFails = Object.fromEntries(JUDGE_IDS.map((j) => [j, 0]));
  for (const r of results) {
    for (const j of Object.keys(r.fails)) {
      if (j in judgeFails) judgeFails[j] += 1;
    }
  }

  console.log("=== Dimension Breakdown ===");
  for (const [dim, stat] of Object.entries(byDim)) {
    console.log(`  ${dim}: ${stat.pass}/${stat.total}`);
  }

  console.log("\n=== 20 Deterministic Auto-Judges Breakdown ===");
  for (const j of JUDGE_IDS) {
    const cnt = judgeFails[j];
    const rate = Math.round(((total - cnt) / total) * 1000) / 10;
    console.log(`  ${j.padEnd(24)} : ${total - cnt}/${total} (${rate}%) | fails=${cnt}`);
  }

  const failures = results.filter((r) => !r.ok);
  if (failures.length > 0) {
    console.log(`\n=== Failed Cases (${failures.length}) ===`);
    for (const f of failures) {
      console.log(`FAIL | ${f.id} (${f.dimension}) | ${f.latencyMs}ms | len=${f.answerLen} | ${f.failedJudges.join(" | ")}`);
    }
  }

  // 5 Benchmark Thresholds aggregated from the 20 judges
  const th = dataset.thresholds || {};
  const schemaFailCases = results.filter((r) =>
    ["01_http_200", "02_json_fields", "03_no_fallback", "04_followups_contract"].some((j) => r.fails[j])
  ).length;
  const hallucFailCases = results.filter((r) =>
    ["09_fact_must_match", "10_no_forbidden_claim", "11_no_internal_leak", "12_idiomatic_terms"].some((j) => r.fails[j])
  ).length;
  const uiFailCases = results.filter((r) =>
    ["05_answer_max_len", "06_answer_min_len", "07_chip_max_len", "08_markdown_balance"].some((j) => r.fails[j])
  ).length;
  const empathyFailCases = results.filter((r) =>
    ["16_offtopic_guardrail", "17_empathy_lead"].some((j) => r.fails[j])
  ).length;

  const schemaRate = ((total - schemaFailCases) / total) * 100;
  const hallucRate = ((total - hallucFailCases) / total) * 100;
  const uiRate = ((total - uiFailCases) / total) * 100;
  const empathyRate = ((total - empathyFailCases) / total) * 100;
  const thresholdsOk =
    schemaRate >= (th.schemaPassRate ?? 100) &&
    hallucRate >= (th.hallucinationPassRate ?? 100) &&
    uiRate >= (th.lengthBudgetPassRate ?? 98) &&
    empathyRate >= (th.empathyGuardrailPassRate ?? 100) &&
    avgLatencyMs <= (th.maxAvgLatencyMs ?? 8000);

  console.log(`\n=== Summary (${((Date.now() - tAll) / 1000).toFixed(1)}s wall) ===`);
  console.log(
    `Benchmark v${dataset.version} (20 judges) | Score: ${passed}/${total} (${passRate}%) | Avg latency: ${avgLatencyMs}ms | Thresholds: ${thresholdsOk ? "ALL PASS" : "BELOW BAR"}`
  );

  if (compareName) {
    const compPath = path.join(benchDir, `${compareName}.json`);
    if (fs.existsSync(compPath)) {
      const prevRound = JSON.parse(fs.readFileSync(compPath, "utf8"));
      const prevMap = new Map(prevRound.results.map((r) => [r.id, r]));
      const fixed = [];
      const regressed = [];
      for (const r of results) {
        const p = prevMap.get(r.id);
        if (!p) continue;
        if (!p.ok && r.ok) fixed.push(r.id);
        if (p.ok && !r.ok) regressed.push(r.id);
      }
      console.log(`\n=== Diff vs ${compareName} (${prevRound.passRate}% -> ${passRate}%) ===`);
      console.log(`  Fixed (${fixed.length}): ${fixed.join(", ") || "none"}`);
      console.log(`  Regressed (${regressed.length}): ${regressed.join(", ") || "none"}`);
    }
  }

  if (roundName) {
    const outPath = path.join(benchDir, `${roundName}.json`);
    fs.writeFileSync(
      outPath,
      JSON.stringify(
        {
          round: roundName,
          ranAt: new Date().toISOString(),
          datasetVersion: dataset.version,
          commit: getGitSha(),
          target: baseUrl,
          passed,
          total,
          passRate,
          avgLatencyMs,
          judgeFails,
          results,
        },
        null,
        2
      ) + "\n"
    );
    console.log(`Saved full round output -> benchmarks/indie-agent/${roundName}.json`);
  }

  if (shouldSave) {
    history.runs.push({
      ranAt: new Date().toISOString(),
      datasetVersion: dataset.version,
      commit: getGitSha(),
      target: baseUrl,
      note: noteArg || roundName || undefined,
      passed,
      total,
      passRate,
      avgLatencyMs,
      judgeFails,
      failedIds: failures.map((f) => f.id),
    });
    fs.writeFileSync(historyPath, JSON.stringify(history, null, 2) + "\n");
    console.log(`Appended benchmark snapshot -> benchmarks/indie-agent/history.json`);
  }

  process.exit(thresholdsOk ? 0 : 1);
})();
