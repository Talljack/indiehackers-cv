import { NextRequest, NextResponse } from "next/server";
import { requireSignedInUser } from "@/lib/auth-guard";
import { getServiceSupabase } from "@/lib/billing";
import { mergeVerifiedProfileMeta } from "@/lib/app-store";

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

async function fetchRealContributions(
  username: string,
  headers: Record<string, string>
): Promise<{
  contributionsLastYear: number;
  heatmap: number[];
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
                  weeks?: { contributionDays?: { contributionCount?: number }[] }[];
                };
              };
            };
          };
        };
        const cal =
          gqlData.data?.user?.contributionsCollection?.contributionCalendar;
        if (cal && Array.isArray(cal.weeks) && cal.weeks.length > 0) {
          const allDays = cal.weeks.flatMap((w) =>
            (w.contributionDays ?? []).map((d) =>
              countToLevel(Number(d.contributionCount ?? 0))
            )
          );
          const last84 = allDays.slice(-84);
          while (last84.length < 84) last84.unshift(0);
          return {
            contributionsLastYear: Number(cal.totalContributions ?? 0),
            heatmap: last84,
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

  return {
    contributionsLastYear: recentCommits,
    heatmap: dayCounts.map(countToLevel),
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
          githubContributions: contrib.contributionsLastYear,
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
      exactContributions: contrib.exact,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to reach GitHub API." },
      { status: 502 }
    );
  }
}
