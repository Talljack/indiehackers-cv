#!/usr/bin/env node
/**
 * Reusable Indie Hacker Research & Discovery Script
 * Pulls live public signals from:
 *  1) Hacker News Algolia API ("Show HN" top SaaS / solo maker launches)
 *  2) GitHub Public API (live repo counts, stars & bio for any maker handle)
 *
 * Usage:
 *   node scripts/pull-indie-makers.mjs                # Pull top Show HN maker launches
 *   node scripts/pull-indie-makers.mjs --github levelsio,marclou,theowenyoung
 */

import fs from "node:fs";
import path from "node:path";

const OUT_DIR = path.join(process.cwd(), "data");
const OUT_FILE = path.join(OUT_DIR, "researched-leads.json");

async function fetchShowHN(limit = 20) {
  const url = `https://hn.algolia.com/api/v1/search?query=Show%20HN%20MRR%20OR%20SaaS&tags=show_hn&hitsPerPage=${limit}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HN Algolia HTTP ${res.status}`);
  const data = await res.json();
  return (data.hits || []).map((hit) => ({
    source: "hacker_news_show_hn",
    title: hit.title,
    author: hit.author,
    url: hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`,
    hnDiscussion: `https://news.ycombinator.com/item?id=${hit.objectID}`,
    points: hit.points,
    comments: hit.num_comments,
    createdAt: hit.created_at,
  }));
}

async function fetchGithubMakers(handles) {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "indiehackers-cv-research",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const results = [];
  for (const handle of handles) {
    try {
      const [uRes, rRes] = await Promise.all([
        fetch(`https://api.github.com/users/${encodeURIComponent(handle)}`, {
          headers,
        }),
        fetch(
          `https://api.github.com/users/${encodeURIComponent(handle)}/repos?per_page=100&sort=updated`,
          { headers }
        ),
      ]);
      if (!uRes.ok) continue;
      const u = await uRes.json();
      const repos = rRes.ok ? await rRes.json() : [];
      const totalStars = repos.reduce(
        (sum, r) => sum + (r.stargazers_count || 0),
        0
      );
      results.push({
        source: "github_public_api",
        username: u.login,
        name: u.name || u.login,
        bio: u.bio,
        location: u.location,
        website: u.blog,
        xHandle: u.twitter_username,
        publicRepos: u.public_repos,
        followers: u.followers,
        totalStars,
        topRepos: repos
          .sort((a, b) => (b.stargazers_count || 0) - (a.stargazers_count || 0))
          .slice(0, 3)
          .map((r) => ({
            name: r.name,
            stars: r.stargazers_count,
            url: r.html_url,
            description: r.description,
          })),
      });
    } catch (err) {
      console.warn(`Failed to fetch GitHub user ${handle}:`, err.message);
    }
  }
  return results;
}

async function main() {
  const ghArgIdx = process.argv.indexOf("--github");
  const handles =
    ghArgIdx !== -1 && process.argv[ghArgIdx + 1]
      ? process.argv[ghArgIdx + 1].split(",").map((s) => s.trim()).filter(Boolean)
      : ["levelsio", "trungdq88", "theowenyoung", "sindresorhus", "euboid"];

  console.log("🔍 Pulling indie hacker leads from Show HN + GitHub...");
  const [showHn, githubMakers] = await Promise.all([
    fetchShowHN(15).catch((e) => {
      console.warn("Show HN fetch skipped:", e.message);
      return [];
    }),
    fetchGithubMakers(handles),
  ]);

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const payload = {
    pulledAt: new Date().toISOString(),
    counts: { showHn: showHn.length, githubMakers: githubMakers.length },
    githubMakers,
    showHn,
  };

  fs.writeFileSync(OUT_FILE, JSON.stringify(payload, null, 2), "utf8");
  console.log(
    `✅ Saved ${showHn.length} Show HN launches + ${githubMakers.length} GitHub maker profiles to ${OUT_FILE}`
  );
}

main();
