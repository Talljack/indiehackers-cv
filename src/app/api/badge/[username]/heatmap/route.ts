import { NextRequest } from "next/server";
import { getMakerByUsername } from "@/lib/profiles";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function countToLevel(count: number): number {
  if (count <= 0) return 0;
  if (count <= 2) return 1;
  if (count <= 5) return 2;
  if (count <= 10) return 3;
  return 4;
}

async function fetchLiveGraphQLHeatmap(githubHandle: string) {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token || !/^[a-zA-Z0-9-]+$/.test(githubHandle)) return null;
  try {
    const res = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        "User-Agent": "indiehackers-cv",
      },
      body: JSON.stringify({
        query: `query($login: String!) {
          user(login: $login) {
            contributionsCollection {
              contributionCalendar {
                totalContributions
                weeks {
                  contributionDays {
                    date
                    contributionCount
                  }
                }
              }
            }
          }
        }`,
        variables: { login: githubHandle },
      }),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      data?: {
        user?: {
          contributionsCollection?: {
            contributionCalendar?: {
              totalContributions?: number;
              weeks?: {
                contributionDays?: { date?: string; contributionCount?: number }[];
              }[];
            };
          };
        };
      };
    };
    const cal = json.data?.user?.contributionsCollection?.contributionCalendar;
    if (!cal || !Array.isArray(cal.weeks)) return null;
    const allDays = cal.weeks.flatMap((w) =>
      (w.contributionDays ?? []).map((d) => {
        const count = Number(d.contributionCount ?? 0);
        return { date: String(d.date || ""), count, level: countToLevel(count) };
      })
    );
    let longestStreak = 0;
    let run = 0;
    let activeDays = 0;
    for (const d of allDays) {
      if (d.count > 0) {
        activeDays += 1;
        run += 1;
        if (run > longestStreak) longestStreak = run;
      } else {
        run = 0;
      }
    }
    let currentStreak = 0;
    let i = allDays.length - 1;
    if (i >= 0 && allDays[i].count === 0) i -= 1;
    while (i >= 0 && allDays[i].count > 0) {
      currentStreak += 1;
      i -= 1;
    }
    return {
      total: Number(cal.totalContributions ?? 0),
      days: allDays.slice(-182),
      currentStreak,
      longestStreak,
      activeDays,
    };
  } catch {
    return null;
  }
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ username: string }> }
) {
  const { username } = await context.params;
  const cleanUser = decodeURIComponent(username).trim();
  const profile = await getMakerByUsername(cleanUser);

  const githubHandle = profile?.githubHandle || cleanUser;
  let days = profile?.githubStats?.days;
  let totalContribs = profile?.githubStats?.contributionsLastYear ?? 0;
  let currentStreak = profile?.githubStats?.currentStreak ?? 0;
  let longestStreak = profile?.githubStats?.longestStreak ?? 0;
  let activeDays = profile?.githubStats?.activeDays ?? 0;

  if (!days || days.length < 84) {
    const live = await fetchLiveGraphQLHeatmap(githubHandle);
    if (live) {
      days = live.days;
      totalContribs = live.total;
      currentStreak = live.currentStreak;
      longestStreak = live.longestStreak;
      activeDays = live.activeDays;
    }
  }

  // Fallback to 84-day level array padded to 26 weeks (182 cells)
  const levels: number[] =
    days && days.length > 0
      ? days.slice(-182).map((d) => d.level)
      : (profile?.githubStats?.heatmap ?? new Array(84).fill(0));
  while (levels.length < 182) levels.unshift(0);

  const palette = ["#18181b", "#064e3b", "#047857", "#10b981", "#34d399"];
  const cellSize = 11;
  const gap = 3;
  const startX = 24;
  const startY = 82;

  const rects: string[] = [];
  for (let i = 0; i < 182; i++) {
    const col = Math.floor(i / 7);
    const row = i % 7;
    const x = startX + col * (cellSize + gap);
    const y = startY + row * (cellSize + gap);
    const lvl = Math.min(4, Math.max(0, levels[i] || 0));
    const fill = palette[lvl];
    const glow = lvl === 4 ? ' filter="url(#glow)"' : "";
    rects.push(
      `<rect x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="2.5" fill="${fill}"${glow}/>`
    );
  }

  const displayHandle = escapeXml(`@${profile?.username || cleanUser}`);
  const totalStr = escapeXml(totalContribs.toLocaleString("en-US"));
  const streakStr = escapeXml(`${currentStreak}d`);
  const longestStr = escapeXml(`${longestStreak}d`);
  const activeStr = escapeXml(`${activeDays}d`);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="760" height="206" viewBox="0 0 760 206" role="img" aria-label="${displayHandle} GitHub Proof-of-Work Heatmap">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#09090d"/>
      <stop offset="100%" stop-color="#11131a"/>
    </linearGradient>
    <filter id="glow" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="1.6" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <rect x="1" y="1" width="758" height="204" rx="18" fill="url(#bg)" stroke="#27272a" stroke-width="1.5"/>

  <text x="24" y="34" fill="#fafafa" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="14" font-weight="700">${displayHandle} · Live GitHub Proof-of-Work</text>
  <rect x="614" y="16" width="122" height="24" rx="12" fill="#064e3b" fill-opacity="0.45" stroke="#10b981" stroke-opacity="0.45"/>
  <text x="675" y="32" text-anchor="middle" fill="#6ee7b7" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="10.5" font-weight="700">indiehackers.cv</text>

  <text x="24" y="60" fill="#34d399" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="13" font-weight="700">${totalStr} contributions (1y)</text>
  <text x="255" y="60" fill="#a1a1aa" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="11.5">🔥 Streak: <tspan fill="#fafafa" font-weight="700">${streakStr}</tspan></text>
  <text x="415" y="60" fill="#a1a1aa" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="11.5">🏆 Best: <tspan fill="#fafafa" font-weight="700">${longestStr}</tspan></text>
  <text x="565" y="60" fill="#a1a1aa" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="11.5">📅 Active: <tspan fill="#fafafa" font-weight="700">${activeStr}</tspan></text>

  <g>${rects.join("")}</g>

  <text x="24" y="192" fill="#71717a" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="10">Last 26 weeks · Real GitHub GraphQL contributions</text>
  <text x="642" y="192" fill="#71717a" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="10">Less</text>
  <rect x="672" y="183" width="9" height="9" rx="2" fill="#18181b"/>
  <rect x="684" y="183" width="9" height="9" rx="2" fill="#064e3b"/>
  <rect x="696" y="183" width="9" height="9" rx="2" fill="#047857"/>
  <rect x="708" y="183" width="9" height="9" rx="2" fill="#10b981"/>
  <rect x="720" y="183" width="9" height="9" rx="2" fill="#34d399"/>
</svg>`;

  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
