#!/usr/bin/env node
/**
 * Dynamic Benchmark Expansion from Production User Feedback
 * Pulls real thumbs-down & fallback interactions from /api/admin/agent-logs,
 * deduplicates against benchmarks/indie-agent/dataset.json, and promotes them
 * into permanent regression cases (ratchet: dataset only grows, never shrinks).
 *
 * Usage:
 *   set -a && source .env.local && set +a
 *   node scripts/promote-bad-cases.mjs [https://indiehackers.cv] [--dry-run]
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const datasetPath = path.join(rootDir, "benchmarks/indie-agent/dataset.json");

const args = process.argv.slice(2);
const baseUrl = (args.find((a) => /^https?:\/\//.test(a)) || "https://indiehackers.cv").replace(/\/$/, "");
const dryRun = args.includes("--dry-run");
const cronSecret = process.env.CRON_SECRET?.trim();

if (!cronSecret) {
  console.error("Missing CRON_SECRET env var. Run: set -a && source .env.local && set +a");
  process.exit(1);
}

function normQuestion(q) {
  return String(q || "")
    .toLowerCase()
    .replace(/[\s\p{P}]/gu, "");
}

function bumpMinor(ver) {
  const parts = String(ver || "2.0.0").split(".").map((n) => Number(n) || 0);
  return `${parts[0]}.${parts[1] + 1}.0`;
}

(async () => {
  const [downRes, fbRes] = await Promise.all([
    fetch(`${baseUrl}/api/admin/agent-logs?filter=down&limit=100`, {
      headers: { Authorization: `Bearer ${cronSecret}` },
    }),
    fetch(`${baseUrl}/api/admin/agent-logs?filter=fallback&limit=100`, {
      headers: { Authorization: `Bearer ${cronSecret}` },
    }),
  ]);

  if (!downRes.ok || !fbRes.ok) {
    console.error(`Failed to fetch admin logs: down=${downRes.status}, fallback=${fbRes.status}`);
    process.exit(1);
  }

  const downData = await downRes.json();
  const fbData = await fbRes.json();
  const candidates = [...(downData.items || []), ...(fbData.items || [])];

  const dataset = JSON.parse(fs.readFileSync(datasetPath, "utf8"));
  const existingNorms = new Set(dataset.cases.map((c) => normQuestion(c.body?.question)));

  const added = [];
  for (const item of candidates) {
    const q = String(item.question || "").trim();
    if (q.length < 4) continue;
    const norm = normQuestion(q);
    if (existingNorms.has(norm)) continue;
    existingNorms.add(norm);

    const newCase = {
      id: `d7-prod-${item.id}`,
      dimension: "7-线上真实BadCase扩容",
      sourceFeedback: {
        interactionId: item.id,
        rating: item.rating || null,
        reason: item.reason || (item.usedFallback ? "fallback" : null),
        capturedAt: item.createdAt,
      },
      body: {
        question: q,
        locale: item.locale === "en" ? "en" : "zh",
        webResearch: Boolean(item.webResearch),
      },
      expect: {
        offTopic: Boolean(item.offTopic),
        ...(item.offTopic ? { maxRefs: 0 } : { minRefs: 2, minFollowUps: 2 }),
      },
    };
    added.push(newCase);
  }

  console.log(
    `Fetched ${candidates.length} production bad-case candidates -> ${added.length} new unique cases to promote.`
  );

  if (added.length === 0) {
    console.log("Dataset is already up to date with all production bad cases.");
    process.exit(0);
  }

  if (dryRun) {
    console.log("[dry-run] Would append:", JSON.stringify(added, null, 2));
    process.exit(0);
  }

  dataset.cases.push(...added);
  dataset.version = bumpMinor(dataset.version);
  fs.writeFileSync(datasetPath, JSON.stringify(dataset, null, 2) + "\n");
  console.log(
    `Promoted ${added.length} cases -> benchmarks/indie-agent/dataset.json (now v${dataset.version}, ${dataset.cases.length} total cases).`
  );
})();
