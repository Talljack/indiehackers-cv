import { NextResponse } from "next/server";
import { z } from "zod";
import { slugifyUsername } from "@/lib/utils";

const ImportProductSchema = z.object({
  url: z.string().min(4).max(400),
});

function pickEmojiForGenre(genre = "", text = ""): string {
  const s = `${genre} ${text}`.toLowerCase();
  if (/health|fitness|sleep|medical/.test(s)) return "💚";
  if (/travel|navigation|car|tesla|trip|map/.test(s)) return "🚗";
  if (/education|english|language|learn|study/.test(s)) return "🎧";
  if (/finance|money|subscription|billing|pay/.test(s)) return "💳";
  if (/productivity|todo|goal|habit|task|calendar/.test(s)) return "🎯";
  if (/photo|video|design|icon|camera|media/.test(s)) return "🎨";
  if (/developer|code|ai|agent|saas|cli|api/.test(s)) return "⚡";
  return "📱";
}

async function importFromAppStore(appId: string, rawUrl: string) {
  for (const country of ["us", "cn"]) {
    try {
      const res = await fetch(
        `https://itunes.apple.com/lookup?id=${appId}&country=${country}`,
        { signal: AbortSignal.timeout(8000) }
      );
      if (!res.ok) continue;
      const json = (await res.json()) as {
        results?: {
          trackName?: string;
          description?: string;
          primaryGenreName?: string;
          releaseDate?: string;
          averageUserRating?: number;
          userRatingCount?: number;
          formattedPrice?: string;
          trackViewUrl?: string;
        }[];
      };
      const app = json.results?.[0];
      if (!app?.trackName) continue;

      const firstSentence =
        (app.description || "")
          .split(/\n+/)
          .map((l) => l.trim())
          .find((l) => l.length > 12)
          ?.slice(0, 140) ||
        `${app.trackName} — ${app.primaryGenreName || "iOS"} App`;

      const year = app.releaseDate
        ? new Date(app.releaseDate).getFullYear()
        : new Date().getFullYear();

      const ratingLabel =
        app.userRatingCount && app.averageUserRating
          ? `${app.averageUserRating.toFixed(1)}★ (${app.userRatingCount}) · App Store`
          : `iOS App Store · ${app.formattedPrice || "Free"}`;

      return {
        source: "appstore" as const,
        product: {
          id: `ios-${appId}`,
          slug: slugifyUsername(app.trackName) || `ios-${appId}`,
          name: app.trackName,
          tagline: {
            en: firstSentence,
            zh: firstSentence,
          },
          url: `https://apps.apple.com/app/id${appId}`,
          icon: pickEmojiForGenre(app.primaryGenreName, app.trackName),
          accentColor: "#10B981",
          status: "active" as const,
          mrr: 0,
          users: ratingLabel,
          launchedYear: year,
          techStack: ["iOS", "SwiftUI", app.primaryGenreName || "App Store"].filter(Boolean),
        },
      };
    } catch {
      continue;
    }
  }

  // Fallback if app is newly submitted / not yet indexed in iTunes public lookup
  return {
    source: "appstore" as const,
    product: {
      id: `ios-${appId}`,
      slug: `ios-${appId}`,
      name: `iOS App #${appId}`,
      tagline: {
        en: "Native iOS application on the Apple App Store.",
        zh: "已提交/上架 Apple App Store 的原生 iOS 应用。",
      },
      url: rawUrl.split("?")[0],
      icon: "📱",
      accentColor: "#10B981",
      status: "active" as const,
      mrr: 0,
      users: "iOS App Store",
      launchedYear: new Date().getFullYear(),
      techStack: ["iOS", "SwiftUI"],
    },
  };
}

async function importFromGithub(owner: string, repo: string) {
  const headers: HeadersInit = {
    Accept: "application/vnd.github+json",
    "User-Agent": "indiehackers-cv",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const res = await fetch(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
    { headers, signal: AbortSignal.timeout(8000) }
  );
  if (!res.ok) return null;

  const data = (await res.json()) as {
    name?: string;
    description?: string;
    homepage?: string;
    html_url?: string;
    stargazers_count?: number;
    language?: string;
    topics?: string[];
    created_at?: string;
  };

  const name = data.name || repo;
  const desc = (data.description || `Open-source indie project by ${owner}`).slice(0, 140);
  const stack = [
    ...(data.language ? [data.language] : []),
    ...(Array.isArray(data.topics) ? data.topics.slice(0, 3) : []),
  ];

  return {
    source: "github" as const,
    product: {
      id: `gh-${slugifyUsername(name)}-${Date.now().toString().slice(-4)}`,
      slug: slugifyUsername(name) || "repo",
      name,
      tagline: { en: desc, zh: desc },
      url: data.homepage?.startsWith("http")
        ? data.homepage
        : data.html_url || `https://github.com/${owner}/${repo}`,
      icon: pickEmojiForGenre(data.language, `${name} ${desc}`),
      accentColor: "#06B6D4",
      status: "active" as const,
      mrr: 0,
      users:
        typeof data.stargazers_count === "number" && data.stargazers_count > 0
          ? `${data.stargazers_count.toLocaleString()} ★ on GitHub`
          : "Open Source",
      launchedYear: data.created_at
        ? new Date(data.created_at).getFullYear()
        : new Date().getFullYear(),
      techStack: stack.length > 0 ? stack : ["Open Source"],
    },
  };
}

async function importFromWebsite(normalizedUrl: string) {
  let host = "my-app";
  try {
    host = new URL(normalizedUrl).hostname.replace(/^www\./i, "");
  } catch {
    // ignore
  }

  let title = host.split(".")[0];
  let description = `Indie product live at ${host}`;

  try {
    const res = await fetch(normalizedUrl, {
      headers: { "User-Agent": "indiehackers.cv-importer/1.0" },
      signal: AbortSignal.timeout(6000),
    });
    if (res.ok) {
      const html = await res.text();
      const ogTitle =
        html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
        html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1];
      const ogDesc =
        html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
        html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i)?.[1];

      if (ogTitle) {
        title = ogTitle.split(/[|–—-]/)[0]?.trim().slice(0, 48) || title;
      }
      if (ogDesc) {
        description = ogDesc.trim().slice(0, 140);
      }
    }
  } catch {
    // keep clean hostname fallback
  }

  return {
    source: "website" as const,
    product: {
      id: `web-${slugifyUsername(title)}-${Date.now().toString().slice(-4)}`,
      slug: slugifyUsername(title) || "product",
      name: title,
      tagline: { en: description, zh: description },
      url: normalizedUrl,
      icon: pickEmojiForGenre("", `${title} ${description}`),
      accentColor: "#10B981",
      status: "active" as const,
      mrr: 0,
      launchedYear: new Date().getFullYear(),
      techStack: ["Web", "SaaS"],
    },
  };
}

export async function POST(request: Request) {
  try {
    const parsed = ImportProductSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please paste a valid App Store, GitHub, or website URL." },
        { status: 400 }
      );
    }

    const raw = parsed.data.url.trim();
    const normalized = raw.startsWith("http") ? raw : `https://${raw}`;

    // 1. Apple App Store URL
    const appStoreMatch = normalized.match(/apps\.apple\.com\/.*\/id(\d+)/i);
    if (appStoreMatch?.[1]) {
      const result = await importFromAppStore(appStoreMatch[1], normalized);
      return NextResponse.json({ ok: true, ...result });
    }

    // 2. GitHub Repository URL
    const ghMatch = normalized.match(
      /^https?:\/\/(?:www\.)?github\.com\/([^/\s]+)\/([^/\s#?]+)/i
    );
    if (ghMatch?.[1] && ghMatch?.[2]) {
      const result = await importFromGithub(
        ghMatch[1],
        ghMatch[2].replace(/\.git$/i, "")
      );
      if (result) return NextResponse.json({ ok: true, ...result });
    }

    // 3. Any Website / Web SaaS URL
    const result = await importFromWebsite(normalized);
    return NextResponse.json({ ok: true, ...result });
  } catch {
    return NextResponse.json(
      { error: "Failed to import product metadata from that URL." },
      { status: 500 }
    );
  }
}
