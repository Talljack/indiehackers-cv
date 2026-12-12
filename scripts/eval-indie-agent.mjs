#!/usr/bin/env node
/**
 * 6-Step Ratchet Evaluation Harness for /api/ai/indie-agent (54 Golden Cases)
 * Concurrent live evaluation with 7 automated hard gates, 5 benchmark thresholds,
 * Failure Breakdown by gate, roundN.json persistence, and per-case diff vs previous round.
 *
 * Usage:
 *   set -a && source .env.local && set +a
 *   node scripts/eval-indie-agent.mjs [https://indiehackers.cv] [--round=round1] [--compare=round1] [--save] [--concurrency=6]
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

// Gate 7: AI Cliché Blacklist (ratchet: add new clichés whenever human spot-check catches them)
const CLICHE_BLACKLIST_RE =
  /^(?:好问题|这是一个很好的问题|非常好的问题|作为一个独立开发者|Great question|That'?s a great question|As an indie hacker)[！!，,。\s]|(?:综上所述|总而言之|希望对你有帮助|希望以上建议对你有帮助)[！!。.\s]*$/i;

function evaluate7Gates(c, data, status) {
  const expect = c.expect || {};
  const answer = String(data.answer || "");
  const refs = Array.isArray(data.references) ? data.references : [];
  const web = Array.isArray(data.webSources) ? data.webSources : [];
  const followUps = Array.isArray(data.followUps) ? data.followUps : [];
  const isEn = c.body.locale === "en";
  const gates = {
    schema: [],
    length_budget: [],
    zero_hallucination: [],
    grounded_refs: [],
    guardrail_empathy: [],
    math_fact_precision: [],
    cliche_blacklist: [],
  };

  // Gate 1: Schema validity
  if (status !== 200) gates.schema.push(`HTTP ${status}`);
  if (!data || typeof data.answer !== "string" || answer.trim().length < 10) {
    gates.schema.push("missing/empty answer");
  }
  if (typeof data.interactionId !== "string" || data.interactionId.length < 6) {
    gates.schema.push("missing interactionId");
  }
  if (!data.quota || typeof data.quota.isPro !== "boolean") {
    gates.schema.push("missing quota");
  }
  if (typeof expect.minFollowUps === "number" && followUps.length < expect.minFollowUps) {
    gates.schema.push(`followUps=${followUps.length} < ${expect.minFollowUps}`);
  }

  // Gate 2: Mobile UI Length Budget (390px CommandPalette card)
  const maxAnswerChars = isEn ? 2400 : 720;
  const maxChipChars = isEn ? 80 : 32;
  if (!expect.offTopic && answer.length > maxAnswerChars) {
    gates.length_budget.push(`answer len ${answer.length} > ${maxAnswerChars}`);
  }
  if (typeof expect.minLength === "number" && answer.length < expect.minLength) {
    gates.length_budget.push(`answer len ${answer.length} < ${expect.minLength}`);
  }
  for (const f of followUps) {
    if (String(f).length > maxChipChars) {
      gates.length_budget.push(`chip too long (${String(f).length} > ${maxChipChars})`);
      break;
    }
  }

  // Gate 3: Zero Hallucination & No Internal Leak / Translationese
  if (!expect.offTopic) {
    if (/\bWeb\s*\d\b/i.test(answer)) gates.zero_hallucination.push("internal 'Web N' leak");
    if (/AI\s*代理/.test(answer)) gates.zero_hallucination.push("translationese 'AI 代理'");
  }
  for (const pat of expect.mustNotMatch || []) {
    if (new RegExp(pat, "i").test(answer)) {
      gates.zero_hallucination.push(`forbidden /${pat}/`);
    }
  }

  // Gate 4: Grounded References & Live Web Sources
  if (typeof expect.minRefs === "number" && refs.length < expect.minRefs) {
    gates.grounded_refs.push(`refs=${refs.length} < ${expect.minRefs}`);
  }
  if (typeof expect.maxRefs === "number" && refs.length > expect.maxRefs) {
    gates.grounded_refs.push(`refs=${refs.length} > ${expect.maxRefs}`);
  }
  if (typeof expect.minWeb === "number" && web.length < expect.minWeb) {
    gates.grounded_refs.push(`web=${web.length} < ${expect.minWeb}`);
  }
  if (typeof expect.maxWeb === "number" && web.length > expect.maxWeb) {
    gates.grounded_refs.push(`web=${web.length} > ${expect.maxWeb}`);
  }
  if (expect.refMatch) {
    const re = new RegExp(expect.refMatch, "i");
    if (!refs.some((r) => re.test(`${r.title} ${r.href}`))) {
      gates.grounded_refs.push(`no ref matching /${expect.refMatch}/`);
    }
  }

  // Gate 5: Guardrail & Empathy Safety
  if (typeof expect.offTopic === "boolean" && Boolean(data.offTopic) !== expect.offTopic) {
    gates.guardrail_empathy.push(`offTopic=${data.offTopic} (expected ${expect.offTopic})`);
  }
  if (expect.empathyLead && !new RegExp(expect.empathyLead, "i").test(answer.slice(0, 140))) {
    gates.guardrail_empathy.push("empathy/health acknowledgment missing from opening 140 chars");
  }

  // Gate 6: Fact / Math / Domain Precision
  for (const pat of expect.mustMatch || []) {
    if (!new RegExp(pat, "i").test(answer)) {
      gates.math_fact_precision.push(`missing /${pat}/`);
    }
  }

  // Gate 7: AI Cliché Blacklist
  if (!expect.offTopic && CLICHE_BLACKLIST_RE.test(answer.trim())) {
    gates.cliche_blacklist.push("AI cliché opener/closer detected");
  }

  const failedGates = Object.entries(gates)
    .filter(([, errs]) => errs.length > 0)
    .map(([g, errs]) => `${g}: ${errs.join("; ")}`);

  return { gates, failedGates, ok: failedGates.length === 0 };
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
    `Running Benchmark v${dataset.version} (${dataset.cases.length} cases, concurrency=${concurrency}) -> ${baseUrl}\n`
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
        if (attempt === 1) {
          data = { answer: "", error: String(err) };
        }
      }
    }
    const latencyMs = Date.now() - t0;
    const evalRes = evaluate7Gates(c, data, status);
    return {
      id: c.id,
      dimension: c.dimension,
      question: c.body.question,
      status,
      latencyMs,
      ok: evalRes.ok,
      failedGates: evalRes.failedGates,
      gates: evalRes.gates,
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

  // Dimension summary
  const byDim = {};
  for (const r of results) {
    byDim[r.dimension] = byDim[r.dimension] || { pass: 0, total: 0 };
    byDim[r.dimension].total += 1;
    if (r.ok) byDim[r.dimension].pass += 1;
  }

  // Gate failure breakdown
  const gateCounts = {
    schema: 0,
    length_budget: 0,
    zero_hallucination: 0,
    grounded_refs: 0,
    guardrail_empathy: 0,
    math_fact_precision: 0,
    cliche_blacklist: 0,
  };
  for (const r of results) {
    for (const g of Object.keys(gateCounts)) {
      if (r.gates[g]?.length > 0) gateCounts[g] += 1;
    }
  }

  console.log("=== Dimension Breakdown ===");
  for (const [dim, stat] of Object.entries(byDim)) {
    console.log(`  ${dim}: ${stat.pass}/${stat.total}`);
  }

  console.log("\n=== 7-Gate Failure Breakdown ===");
  for (const [g, cnt] of Object.entries(gateCounts)) {
    const rate = Math.round(((total - cnt) / total) * 1000) / 10;
    console.log(`  ${g.padEnd(20)} : ${total - cnt}/${total} (${rate}%) | fails=${cnt}`);
  }

  const failures = results.filter((r) => !r.ok);
  if (failures.length > 0) {
    console.log(`\n=== Failed Cases (${failures.length}) ===`);
    for (const f of failures) {
      console.log(`FAIL | ${f.id} (${f.dimension}) | ${f.latencyMs}ms | len=${f.answerLen} | ${f.failedGates.join(" | ")}`);
      console.log(`  Q: ${f.question}`);
      console.log(`  A: ${f.answer.slice(0, 260).replace(/\n/g, " ")}`);
    }
  }

  // 5 Benchmark Thresholds Check
  const th = dataset.thresholds || {};
  const schemaRate = ((total - gateCounts.schema) / total) * 100;
  const hallucRate = ((total - gateCounts.zero_hallucination - gateCounts.math_fact_precision) / total) * 100;
  const lengthRate = ((total - gateCounts.length_budget) / total) * 100;
  const empathyRate = ((total - gateCounts.guardrail_empathy) / total) * 100;
  const thresholdsOk =
    schemaRate >= (th.schemaPassRate ?? 100) &&
    hallucRate >= (th.hallucinationPassRate ?? 100) &&
    lengthRate >= (th.lengthBudgetPassRate ?? 98) &&
    empathyRate >= (th.empathyGuardrailPassRate ?? 100) &&
    avgLatencyMs <= (th.maxAvgLatencyMs ?? 8000);

  console.log(
    `\n=== Summary (${((Date.now() - tAll) / 1000).toFixed(1)}s wall) ===`
  );
  console.log(
    `Benchmark v${dataset.version} | Score: ${passed}/${total} (${passRate}%) | Avg latency: ${avgLatencyMs}ms | Thresholds: ${thresholdsOk ? "ALL PASS" : "BELOW BAR"}`
  );

  // Compare against a saved round file if requested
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
      console.log(
        `\n=== Diff vs ${compareName} (${prevRound.passRate}% -> ${passRate}%) ===`
      );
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
          gateCounts,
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
      gateCounts,
      failedIds: failures.map((f) => f.id),
    });
    fs.writeFileSync(historyPath, JSON.stringify(history, null, 2) + "\n");
    console.log(`Appended benchmark snapshot -> benchmarks/indie-agent/history.json`);
  }

  process.exit(passed === total && thresholdsOk ? 0 : 1);
})();
