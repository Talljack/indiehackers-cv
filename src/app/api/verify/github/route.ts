import { NextRequest, NextResponse } from "next/server";
import { requireSignedInUser } from "@/lib/auth-guard";
import { getServiceSupabase } from "@/lib/billing";
import {
  type GithubContributionStats,
  type GithubDayCell,
  mergeVerifiedProfileMeta,
} from "@/lib/app-store";

interface GithubUserResponse {
  login: string;
  name: string | null;
  avatar_url: string;
  bio: string | null;
  public_repos: number;
  followers: number;
}

interface GithubRepoResponse {
  stargazers_count: number;
  pushed_at: string;
}

interface GithubEvent {
  type?: string;
  created_at?: string;
  payload?: { size?: number; commits?: unknown[] };
}

function countToLevel(count: number): number {
  if (count <= 0) return 0;
  if (count <= 2) return 1;
  if (count <= 5) return 2;
  if (count <= 10) return 3;
  return 4;
}

function computeStreakStats(
  days: { date: string; count: number }[]
): GithubContributionStats {
  let longestStreak = 0;
  let running = 0;
  let activeDays = 0;
  let bestDayCount = 0;
  let bestDayDate: string | undefined;

  for (const d of days) {
    if (d.count > 0) {
      activeDays += 1;
      running += 1;
      if (running > longestStreak) longestStreak = running;
      if (d.count > bestDayCount) {
        bestDayCount = d.count;
        bestDayDate = d.date;
      }
    } else {
      running = 0;
    }
  }

  // Current streak: count backwards from today (allowing today = 0 if yesterday > 0)
  let currentStreak = 0;
  let idx = days.length - 1;
  if (idx >= 0 && days[idx].count === 0) {
    idx -= 1;
  }
  while (idx >= 0 && days[idx].count > 0) {
    currentStreak += 1;
    idx -= 1;
  }

  return {
    currentStreak,
    longestStreak,
    activeDays,
    bestDayCount,
    bestDayDate,
  };
}

async function fetchRealContributions(
  username: string,
  headers: Record<string, string>
): Promise<{
  contributionsLastYear: number;
  heatmap: number[];
  days: GithubDayCell[];
  streakStats: GithubContributionStats;
  exact: boolean;
}> {
  // 1. Prefer official GitHub GraphQL contributionsCollection when GITHUB_TOKEN is available
  if (process.env.GITHUB_TOKEN) {
    try {
      const gqlRes = await fetch("https://api.github.com/graphql", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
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
          variables: { login: username },
        }),
        signal: AbortSignal.timeout(8000),
      });

      if (gqlRes.ok) {
        const gqlData = (await gqlRes.json()) as {
          data?: {
            user?: {
              contributionsCollection?: {
                contributionCalendar?: {
                  totalContributions?: number;
                  weeks?: {
                    contributionDays?: {
                      date?: string;
                      contributionCount?: number;
                    }[];
                  }[];
                };
              };
            };
          };
        };
        const cal =
          gqlData.data?.user?.contributionsCollection?.contributionCalendar;
        if (cal && Array.isArray(cal.weeks) && cal.weeks.length > 0) {
          const allDays: GithubDayCell[] = cal.weeks.flatMap((w) =>
            (w.contributionDays ?? []).map((d) => {
              const count = Number(d.contributionCount ?? 0);
              return {
                date: String(d.date || ""),
                count,
                level: countToLevel(count),
              };
            })
          );
          const streakStats = computeStreakStats(allDays);
          const last182 = allDays.slice(-182);
          const last84 = allDays.slice(-84).map((d) => d.level);
          while (last84.length < 84) last84.unshift(0);
          return {
            contributionsLastYear: Number(cal.totalContributions ?? 0),
            heatmap: last84,
            days: last182,
            streakStats,
            exact: true,
          };
        }
      }
    } catch {
      // fall back to public events below
    }
  }

  // 2. Honest fallback: real public events from the last 84 days (no fake random cells)
  const dayCounts = new Array<number>(84).fill(0);
  let recentCommits = 0;
  try {
    const evRes = await fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/events/public?per_page=100`,
      { headers, cache: "no-store", signal: AbortSignal.timeout(8000) }
    );
    if (evRes.ok) {
      const events = (await evRes.json()) as GithubEvent[];
      const nowMs = Date.now();
      for (const ev of events) {
        if (!ev.created_at) continue;
        const diffDays = Math.floor(
          (nowMs - new Date(ev.created_at).getTime()) / 86_400_000
        );
        if (diffDays < 0 || diffDays >= 84) continue;
        const idx = 83 - diffDays;
        const delta =
          ev.type === "PushEvent"
            ? ev.payload?.size || ev.payload?.commits?.length || 1
            : 1;
        dayCounts[idx] += delta;
        recentCommits += delta;
      }
    }
  } catch {
    // keep zeroed honest array
  }

  const now = Date.now();
  const fallbackDays: GithubDayCell[] = dayCounts.map((count, i) => ({
    date: new Date(now - (83 - i) * 86_400_000).toISOString().slice(0, 10),
    count,
    level: countToLevel(count),
  }));

  return {
    contributionsLastYear: recentCommits,
    heatmap: dayCounts.map(countToLevel),
    days: fallbackDays,
    streakStats: computeStreakStats(fallbackDays),
    exact: false,
  };
}

export async function GET(req: NextRequest) {
  const auth = await requireSignedInUser("Please sign in to sync GitHub.");
  if (!auth.ok) return auth.response;

  const username = req.nextUrl.searchParams.get("username")?.trim();
  if (!username || !/^[a-zA-Z0-9-]+$/.test(username)) {
    return NextResponse.json(
      { error: "Invalid GitHub username." },
      { status: 400 }
    );
  }

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "indiehackers-cv",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  try {
    const [userRes, reposRes, contrib] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
        headers,
        next: { revalidate: 3600 },
      }),
      fetch(
        `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated`,
        {
          headers,
          next: { revalidate: 3600 },
        }
      ),
      fetchRealContributions(username, headers),
    ]);

    if (!userRes.ok) {
      return NextResponse.json(
        { error: "GitHub user not found or rate-limited." },
        { status: userRes.status === 404 ? 404 : 502 }
      );
    }

    const user = (await userRes.json()) as GithubUserResponse;
    const repos: GithubRepoResponse[] = reposRes.ok
      ? ((await reposRes.json()) as GithubRepoResponse[])
      : [];

    const totalStars = repos.reduce(
      (sum, r) => sum + (r.stargazers_count || 0),
      0
    );

    // Persist real heatmap + contribution timestamp onto user's verified-meta
    const admin = getServiceSupabase();
    if (admin) {
      const { data: prof } = await admin
        .from("profiles")
        .select("username")
        .eq("user_id", auth.userId)
        .maybeSingle();
      if (prof?.username) {
        await mergeVerifiedProfileMeta(prof.username, {
          githubHeatmap: contrib.heatmap,
          githubDays: contrib.days,
          githubContributions: contrib.contributionsLastYear,
          githubStreakStats: contrib.streakStats,
          githubVerifiedAt: new Date().toISOString(),
        });
      }
    }

    return NextResponse.json({
      username: user.login,
      name: user.name,
      avatarUrl: user.avatar_url,
      bio: user.bio,
      publicRepos: user.public_repos,
      totalStars,
      followers: user.followers,
      estimatedContributions: contrib.contributionsLastYear,
      heatmap: contrib.heatmap,
      days: contrib.days,
      streakStats: contrib.streakStats,
      exactContributions: contrib.exact,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to reach GitHub API." },
      { status: 502 }
    );
  }
}
