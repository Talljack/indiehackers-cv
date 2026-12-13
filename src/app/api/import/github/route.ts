import { NextResponse } from "next/server";
import { requireSignedInUser } from "@/lib/auth-guard";
import { slugifyUsername } from "@/lib/utils";

interface GhUser {
  login: string;
  name?: string | null;
  avatar_url?: string | null;
  bio?: string | null;
  location?: string | null;
  blog?: string | null;
  twitter_username?: string | null;
  public_repos?: number;
  followers?: number;
}

interface GhRepo {
  id: number;
  name: string;
  description?: string | null;
  html_url: string;
  homepage?: string | null;
  stargazers_count?: number;
  language?: string | null;
  fork?: boolean;
  archived?: boolean;
  created_at?: string;
  pushed_at?: string;
  topics?: string[];
}

const ACCENT_PALETTE = ["#10B981", "#38BDF8", "#A855F7", "#F59E0B", "#EC4899"];
const ICON_PALETTE = ["🚀", "⚡", "🛠️", "✨", "📦"];

function normalizeUrl(raw?: string | null): string | undefined {
  if (!raw || !raw.trim()) return undefined;
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export async function GET(request: Request) {
  const auth = await requireSignedInUser("Please sign in to import from GitHub.");
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const rawUsername = (searchParams.get("username") || "").trim().replace(/^@/, "");

  if (!rawUsername || !/^[a-zA-Z0-9-]+$/.test(rawUsername)) {
    return NextResponse.json(
      { error: "Please enter a valid GitHub username." },
      { status: 400 }
    );
  }

  const headers: HeadersInit = {
    Accept: "application/vnd.github+json",
    "User-Agent": "indiehackers-cv",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  try {
    const [userRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(rawUsername)}`, {
        headers,
        next: { revalidate: 300 },
      }),
      fetch(
        `https://api.github.com/users/${encodeURIComponent(rawUsername)}/repos?per_page=100&sort=updated`,
        {
          headers,
          next: { revalidate: 300 },
        }
      ),
    ]);

    if (!userRes.ok) {
      return NextResponse.json(
        { error: `GitHub user @${rawUsername} not found (HTTP ${userRes.status}).` },
        { status: userRes.status === 404 ? 404 : 502 }
      );
    }

    const user = (await userRes.json()) as GhUser;
    const repos = reposRes.ok ? ((await reposRes.json()) as GhRepo[]) : [];

    const ownRepos = repos.filter((r) => !r.fork);
    const totalStars = ownRepos.reduce(
      (sum, r) => sum + (r.stargazers_count || 0),
      0
    );

    const langCounts = new Map<string, number>();
    for (const r of ownRepos) {
      if (r.language) {
        langCounts.set(r.language, (langCounts.get(r.language) || 0) + 1);
      }
    }
    const techStack = Array.from(langCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([lang]) => lang);

    const topRepos = [...ownRepos]
      .sort((a, b) => {
        const scoreA = (a.stargazers_count || 0) * 5 + (a.homepage ? 20 : 0);
        const scoreB = (b.stargazers_count || 0) * 5 + (b.homepage ? 20 : 0);
        return scoreB - scoreA;
      })
      .slice(0, 4);

    const products = topRepos.map((repo, idx) => {
      const stars = repo.stargazers_count || 0;
      const desc =
        repo.description?.trim() ||
        `Open-source project shipped by @${user.login}.`;
      const launchedYear = repo.created_at
        ? new Date(repo.created_at).getFullYear()
        : new Date().getFullYear();
      const homepageUrl = normalizeUrl(repo.homepage);
      let icon = ICON_PALETTE[idx % ICON_PALETTE.length];
      if (homepageUrl) {
        try {
          const host = new URL(homepageUrl).hostname.replace(/^www\./i, "");
          if (host.includes(".") && !host.includes("github.com")) {
            icon = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(
              host
            )}&sz=128`;
          }
        } catch {
          // keep emoji fallback
        }
      }

      return {
        id: `gh-${repo.id}`,
        name: repo.name,
        tagline: {
          en: desc,
          zh: desc,
        },
        url: homepageUrl || repo.html_url,
        icon,
        accentColor: ACCENT_PALETTE[idx % ACCENT_PALETTE.length],
        status: repo.archived ? ("graveyard" as const) : ("active" as const),
        mrr: 0,
        users: stars > 0 ? `${stars.toLocaleString()} ★ on GitHub` : undefined,
        launchedYear,
        techStack: [
          ...(repo.language ? [repo.language] : []),
          ...(Array.isArray(repo.topics) ? repo.topics.slice(0, 2) : []),
        ],
      };
    });

    const recentActive = ownRepos.filter((r) => {
      if (!r.pushed_at) return false;
      const ageMs = Date.now() - new Date(r.pushed_at).getTime();
      return ageMs < 1000 * 60 * 60 * 24 * 365;
    }).length;

    const estimatedContributions = Math.max(
      recentActive * 28 + Math.min(totalStars, 600),
      120
    );

    const bio =
      user.bio?.trim() ||
      `Independent developer shipping software in public (@${user.login}).`;

    return NextResponse.json({
      ok: true,
      imported: {
        username: slugifyUsername(user.login) || "maker",
        name: user.name?.trim() || user.login,
        avatarUrl: user.avatar_url || undefined,
        location: user.location?.trim() || "Remote · Global",
        tagline: {
          en: bio.slice(0, 120),
          zh: bio.slice(0, 120),
        },
        bio: {
          en: bio,
          zh: bio,
        },
        githubHandle: user.login,
        xHandle: user.twitter_username || undefined,
        website: normalizeUrl(user.blog),
        techStack: techStack.length > 0 ? techStack : ["TypeScript", "Next.js"],
        githubStats: {
          publicRepos: user.public_repos ?? ownRepos.length,
          totalStars,
          contributionsLastYear: estimatedContributions,
        },
        products,
        milestones: [
          {
            year: String(new Date().getFullYear()),
            title: {
              en: `Imported ${ownRepos.length} repositories & ${totalStars.toLocaleString()} stars from GitHub (@${user.login}).`,
              zh: `从 GitHub (@${user.login}) 一键导入 ${ownRepos.length} 个公开项目与 ${totalStars.toLocaleString()} 颗 Star。`,
            },
            metric: `${totalStars} ★`,
          },
        ],
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to reach GitHub API right now." },
      { status: 500 }
    );
  }
}
