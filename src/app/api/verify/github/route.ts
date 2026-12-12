import { NextRequest, NextResponse } from "next/server";
import { requireSignedInUser } from "@/lib/auth-guard";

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
    const [userRes, reposRes] = await Promise.all([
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

    const oneYearAgo = Date.now() - 365 * 24 * 60 * 60 * 1000;
    const activeReposLastYear = repos.filter(
      (r) => r.pushed_at && new Date(r.pushed_at).getTime() > oneYearAgo
    ).length;

    return NextResponse.json({
      username: user.login,
      name: user.name,
      avatarUrl: user.avatar_url,
      bio: user.bio,
      publicRepos: user.public_repos,
      totalStars,
      followers: user.followers,
      estimatedContributions: Math.max(activeReposLastYear * 42, 120),
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to reach GitHub API." },
      { status: 502 }
    );
  }
}
