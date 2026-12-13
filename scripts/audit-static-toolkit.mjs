#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const ENV_PATH = path.join(ROOT, ".env.local");
if (fs.existsSync(ENV_PATH)) {
  for (const line of fs.readFileSync(ENV_PATH, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
}

const TARGET_FILES = [
  "src/data/indie-toolkit.ts",
  "src/data/launch-directories.ts",
].filter((f) => fs.existsSync(path.join(ROOT, f)));

const urlEntries = [];
const seen = new Set();
for (const rel of TARGET_FILES) {
  const src = fs.readFileSync(path.join(ROOT, rel), "utf8");
  for (const m of src.matchAll(/url:\s*"(https?:\/\/[^"]+)"/g)) {
    const url = m[1];
    if (seen.has(url)) continue;
    seen.add(url);
    urlEntries.push({ file: rel, url });
  }
}

async function checkOne(entry) {
  const { url, file } = entry;
  const gh = url.match(/^https?:\/\/(?:www\.)?github\.com\/([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)\/?$/i);
  const nonRepoOwners = new Set(["topics", "explore", "marketplace", "sponsors", "orgs", "users", "search"]);
  if (gh && !nonRepoOwners.has(gh[1].toLowerCase())) {
    const headers = {
      Accept: "application/vnd.github+json",
      "User-Agent": "indiehackers-cv-static-audit",
    };
    if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN.trim()}`;
    try {
      const res = await fetch(`https://api.github.com/repos/${gh[1]}/${gh[2]}`, {
        headers,
        signal: AbortSignal.timeout(5000),
      });
      if (res.status === 404 || res.status === 410) {
        return { ...entry, status: "DEAD", detail: `GitHub HTTP ${res.status}` };
      }
      if (res.ok) {
        const d = await res.json();
        if (d.archived || d.disabled) {
          return { ...entry, status: "ARCHIVED", detail: "GitHub repo archived" };
        }
        const ageDays = d.pushed_at ? Math.round((Date.now() - Date.parse(d.pushed_at)) / 86_400_000) : 0;
        if (ageDays > 540) {
          return { ...entry, status: "STALE", detail: `No commits for ${ageDays}d` };
        }
        return { ...entry, status: "OK", detail: `GH ★${d.stargazers_count} (${ageDays}d ago)` };
      }
    } catch (e) {
      return { ...entry, status: "WARN", detail: e.message };
    }
  }

  try {
    let res = await fetch(url, {
      method: "HEAD",
      redirect: "follow",
      headers: { "User-Agent": "Mozilla/5.0 indiehackers-cv-audit/1.0" },
      signal: AbortSignal.timeout(6000),
    });
    if (res.status === 405 || res.status === 403) {
      res = await fetch(url, {
        method: "GET",
        redirect: "follow",
        headers: { "User-Agent": "Mozilla/5.0 indiehackers-cv-audit/1.0" },
        signal: AbortSignal.timeout(6000),
      });
    }
    if (res.status === 404 || res.status === 410) {
      return { ...entry, status: "DEAD", detail: `HTTP ${res.status}` };
    }
    if (res.ok || res.status === 403 || res.status === 429) {
      return { ...entry, status: "OK", detail: `HTTP ${res.status}` };
    }
    return { ...entry, status: "WARN", detail: `HTTP ${res.status}` };
  } catch (e) {
    return { ...entry, status: "DEAD", detail: e.cause?.code || e.message };
  }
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

const t0 = Date.now();
console.log(`Auditing ${urlEntries.length} static links across ${TARGET_FILES.join(", ")}...`);
const results = await runPool(urlEntries, 12, checkOne);
const sec = ((Date.now() - t0) / 1000).toFixed(1);

const dead = results.filter((r) => r.status === "DEAD" || r.status === "ARCHIVED");
const stale = results.filter((r) => r.status === "STALE");
const warn = results.filter((r) => r.status === "WARN");
const ok = results.filter((r) => r.status === "OK");

console.log(`\nDone in ${sec}s -> OK: ${ok.length}, DEAD/ARCHIVED: ${dead.length}, STALE: ${stale.length}, WARN: ${warn.length}`);
for (const r of [...dead, ...stale, ...warn]) {
  console.log(`  [${r.status}] (${r.file}) ${r.url} -> ${r.detail}`);
}
