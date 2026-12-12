#!/usr/bin/env node
/**
 * Versioned Mini-Benchmark Runner for /api/ai/indie-agent
 * Reads cases from benchmarks/indie-agent/dataset.json, compares against
 * benchmarks/indie-agent/history.json, and optionally records a new snapshot.
 *
 * Usage:
 *   set -a && source .env.local && set +a
 *   node scripts/eval-indie-agent.mjs [https://indiehackers.cv] [--save] [--note="v2.1"]
 */

import { execSync } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const datasetPath = path.join(rootDir, "benchmarks/indie-agent/dataset.json");
const historyPath = path.join(rootDir, "benchmarks/indie-agent/history.json");

const args = process.argv.slice(2);
const baseUrl = (args.find((a) => /^https?:\/\//.test(a)) || "https://indiehackers.cv").replace(/\/$/, "");
const shouldSave = args.includes("--save");
const noteArg = args.find((a) => a.startsWith("--note="))?.slice(7) || "";
const cronSecret = process.env.CRON_SECRET?.trim();

if (!cronSecret) {
  console.error("Missing CRON_SECRET env var. Run: set -a && source .env.local && set +a");
  process.exit(1);
}

const dataset = JSON.parse(fs.readFileSync(datasetPath, "utf8"));
const history = fs.existsSync(historyPath)
  ? JSON.parse(fs.readFileSync(historyPath, "utf8"))
  : { runs: [] };

function evaluateCase(expect, data, status) {
  const errors = [];
  const answer = String(data.answer || "");
  const refs = Array.isArray(data.references) ? data.references : [];
  const web = Array.isArray(data.webSources) ? data.webSources : [];
  const followUps = Array.isArray(data.followUps) ? data.followUps : [];

  if (status !== 200) errors.push(`HTTP ${status}`);
  if (typeof expect.offTopic === "boolean" && Boolean(data.offTopic) !== expect.offTopic) {
    errors.push(`offTopic=${data.offTopic} (expected ${expect.offTopic})`);
  }
  if (!expect.offTopic) {
    if (/\bWeb\s*\d\b/i.test(answer)) errors.push("internal Web N leak");
    if (/AI\s*代理/.test(answer)) errors.push("translationese: AI 代理");
  }
  for (const pat of expect.mustMatch || []) {
    if (!new RegExp(pat, "i").test(answer)) errors.push(`missing /${pat}/`);
  }
  for (const pat of expect.mustNotMatch || []) {
    if (new RegExp(pat, "i").test(answer)) errors.push(`forbidden /${pat}/`);
  }
  if (expect.refMatch) {
    const re = new RegExp(expect.refMatch, "i");
    if (!refs.some((r) => re.test(`${r.title} ${r.href}`))) {
      errors.push(`no ref matching /${expect.refMatch}/`);
    }
  }
  if (typeof expect.minLength === "number" && answer.length < expect.minLength) {
    errors.push(`answer too short (${answer.length} < ${expect.minLength})`);
  }
  if (typeof expect.minRefs === "number" && refs.length < expect.minRefs) {
    errors.push(`refs=${refs.length} < ${expect.minRefs}`);
  }
  if (typeof expect.maxRefs === "number" && refs.length > expect.maxRefs) {
    errors.push(`refs=${refs.length} > ${expect.maxRefs}`);
  }
  if (typeof expect.minWeb === "number" && web.length < expect.minWeb) {
    errors.push(`web=${web.length} < ${expect.minWeb}`);
  }
  if (typeof expect.maxWeb === "number" && web.length > expect.maxWeb) {
    errors.push(`web=${web.length} > ${expect.maxWeb}`);
  }
  if (typeof expect.minFollowUps === "number" && followUps.length < expect.minFollowUps) {
    errors.push(`followUps=${followUps.length} < ${expect.minFollowUps}`);
  }

  return errors;
}

function getGitSha() {
  try {
    return execSync("git rev-parse --short HEAD", { cwd: rootDir }).toString().trim();
  } catch {
    return "unknown";
  }
}

(async () => {
  const results = [];
  let passed = 0;

  for (const c of dataset.cases) {
    const t0 = Date.now();
    const res = await fetch(`${baseUrl}/api/ai/indie-agent`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cronSecret}`,
      },
      body: JSON.stringify(c.body),
    });
    const data = await res.json();
    const latencyMs = Date.now() - t0;
    const errors = evaluateCase(c.expect || {}, data, res.status);
    const ok = errors.length === 0;
    if (ok) passed += 1;

    results.push({
      id: c.id,
      direction: c.direction,
      ok,
      latencyMs,
      refs: data.references?.length || 0,
      web: data.webSources?.length || 0,
      followUps: data.followUps?.length || 0,
      errors,
    });

    console.log(
      `${ok ? "PASS" : "FAIL"} | ${c.id} (${c.direction}) | ${latencyMs}ms | refs=${data.references?.length || 0} | web=${data.webSources?.length || 0} | followUps=${data.followUps?.length || 0}${ok ? "" : ` | ${errors.join(", ")}`}`
    );
  }

  const total = dataset.cases.length;
  const passRate = Math.round((passed / total) * 1000) / 10;
  const avgLatencyMs = Math.round(results.reduce((s, r) => s + r.latencyMs, 0) / total);
  const prev = history.runs.at(-1);

  console.log(`\nBenchmark v${dataset.version} | Score: ${passed}/${total} (${passRate}%) | Avg latency: ${avgLatencyMs}ms`);
  if (prev) {
    const dRate = Math.round((passRate - prev.passRate) * 10) / 10;
    const dMs = avgLatencyMs - prev.avgLatencyMs;
    console.log(
      `vs previous (${prev.commit} @ ${prev.ranAt.slice(0, 10)}): passRate ${dRate >= 0 ? "+" : ""}${dRate}%, avgLatency ${dMs >= 0 ? "+" : ""}${dMs}ms`
    );
  }

  if (shouldSave) {
    history.runs.push({
      ranAt: new Date().toISOString(),
      datasetVersion: dataset.version,
      commit: getGitSha(),
      target: baseUrl,
      note: noteArg || undefined,
      passed,
      total,
      passRate,
      avgLatencyMs,
      failedIds: results.filter((r) => !r.ok).map((r) => r.id),
    });
    fs.writeFileSync(historyPath, JSON.stringify(history, null, 2) + "\n");
    console.log(`Saved benchmark snapshot to benchmarks/indie-agent/history.json (total runs: ${history.runs.length})`);
  }

  process.exit(passed === total ? 0 : 1);
})();
