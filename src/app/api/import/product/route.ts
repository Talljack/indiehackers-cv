import { NextResponse } from "next/server";
import { z } from "zod";
import {
  isSafePublicUrl,
  requireSignedInUser,
  safeFetchPublicUrl,
} from "@/lib/auth-guard";
import { slugifyUsername } from "@/lib/utils";

const ImportProductSchema = z.object({
  url: z.string().min(4).max(400),
});

interface ITunesResult {
  wrapperType?: string;
  kind?: string;
  trackId?: number;
  artistId?: number;
  artistName?: string;
  trackName?: string;
  description?: string;
  primaryGenreName?: string;
  releaseDate?: string;
  averageUserRating?: number;
  userRatingCount?: number;
  formattedPrice?: string;
  trackViewUrl?: string;
  artworkUrl512?: string;
  artworkUrl100?: string;
  artworkUrl60?: string;
  screenshotUrls?: string[];
  ipadScreenshotUrls?: string[];
}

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

function cleanFirstLine(text = "", fallback: string): string {
  const line = text
    .split(/\n+/)
    .map((l) => l.trim().replace(/^[•·\-–—*]+\s*/, ""))
    .find((l) => l.length > 10);
  if (!line) return fallback;
  return line.length > 140 ? `${line.slice(0, 137).trim()}...` : line;
}

function resolveHighResAppStoreIcon(app: ITunesResult): string {
  if (app.artworkUrl512) return app.artworkUrl512;
  if (app.artworkUrl100) {
    return app.artworkUrl100.replace(/100x100bb/i, "512x512bb");
  }
  if (app.artworkUrl60) {
    return app.artworkUrl60.replace(/60x60bb/i, "512x512bb");
  }
  return pickEmojiForGenre(app.primaryGenreName, app.trackName);
}

function formatBilingualAppName(enName?: string, zhName?: string): string {
  const cleanEn = (enName || "").trim();
  const cleanZh = (zhName || "").trim();
  if (!cleanEn) return cleanZh || "iOS App";
  if (!cleanZh || cleanZh.toLowerCase() === cleanEn.toLowerCase()) {
    return cleanEn;
  }

  const baseEn = cleanEn.split(/\s*[:—–-]\s*/)[0]?.trim() || cleanEn;
  const baseZh = cleanZh.split(/\s*[:—–-]\s*/)[0]?.trim() || cleanZh;

  if (
    baseZh &&
    baseZh.toLowerCase() !== baseEn.toLowerCase() &&
    baseZh.length <= 12 &&
    baseEn.length <= 24
  ) {
    return `${baseEn} · ${baseZh}`;
  }

  return cleanEn;
}

function buildAppStoreProduct(
  appId: string,
  enApp?: ITunesResult,
  zhApp?: ITunesResult
) {
  const primary = enApp || zhApp!;
  const enFallback = `${primary.trackName || "iOS App"} — ${primary.primaryGenreName || "iOS"} App`;
  const zhFallback = `${(zhApp || primary).trackName || "iOS 应用"} — App Store 已上架应用`;

  const enTagline = cleanFirstLine(
    enApp?.description || primary.description,
    enFallback
  );
  const zhTagline = cleanFirstLine(
    zhApp?.description || primary.description,
    zhFallback
  );

  const year = primary.releaseDate
    ? new Date(primary.releaseDate).getFullYear()
    : new Date().getFullYear();

  const ratingCount =
    enApp?.userRatingCount ?? zhApp?.userRatingCount ?? 0;
  const avgRating =
    enApp?.averageUserRating ?? zhApp?.averageUserRating ?? 0;
  const ratingLabel =
    ratingCount > 0 && avgRating > 0
      ? `${avgRating.toFixed(1)}★ (${ratingCount}) · App Store`
      : `iOS App Store · ${primary.formattedPrice || "Free"}`;

  const displayName = formatBilingualAppName(enApp?.trackName, zhApp?.trackName);
  const icon = resolveHighResAppStoreIcon(primary);
  const coverImage =
    zhApp?.screenshotUrls?.[0] ||
    enApp?.screenshotUrls?.[0] ||
    primary.screenshotUrls?.[0] ||
    primary.ipadScreenshotUrls?.[0] ||
    undefined;

  return {
    id: `ios-${appId}`,
    slug: slugifyUsername(enApp?.trackName || primary.trackName || `ios-${appId}`) || `ios-${appId}`,
    name: displayName,
    tagline: {
      en: enTagline,
      zh: zhTagline,
    },
    url: `https://apps.apple.com/app/id${appId}`,
    coverImage: coverImage && /^https:\/\//i.test(coverImage) ? coverImage : undefined,
    icon,
    accentColor: "#10B981",
    status: "active" as const,
    mrr: 0,
    users: ratingLabel,
    launchedYear: year,
    techStack: ["iOS", "SwiftUI", primary.primaryGenreName || "App Store"].filter(
      Boolean
    ),
  };
}

async function fetchITunesLookup(url: string): Promise<ITunesResult[]> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(9000) });
    if (!res.ok) return [];
    const json = (await res.json()) as { results?: ITunesResult[] };
    return Array.isArray(json.results) ? json.results : [];
  } catch {
    return [];
  }
}

async function importFromAppStoreDeveloper(
  artistId: string,
  urlCountry?: string
) {
  const countries = Array.from(
    new Set([urlCountry?.toLowerCase(), "us", "cn"].filter(Boolean) as string[])
  );

  const countryResults = await Promise.all(
    countries.map(async (country) => ({
      country,
      results: await fetchITunesLookup(
        `https://itunes.apple.com/lookup?id=${encodeURIComponent(
          artistId
        )}&entity=software&limit=50&country=${country}`
      ),
    }))
  );

  let artistName = "";
  const byTrackId = new Map<
    string,
    { en?: ITunesResult; zh?: ITunesResult; any: ITunesResult; releaseTs: number }
  >();

  for (const { country, results } of countryResults) {
    for (const item of results) {
      if (item.wrapperType === "artist" && item.artistName && !artistName) {
        artistName = item.artistName;
      }
      // Strictly keep live published App Store software releases only
      if (item.wrapperType !== "software" || !item.trackId || !item.trackName) {
        continue;
      }
      if (!artistName && item.artistName) {
        artistName = item.artistName;
      }

      const id = String(item.trackId);
      const releaseTs = item.releaseDate ? new Date(item.releaseDate).getTime() : 0;
      const existing = byTrackId.get(id) || { any: item, releaseTs };
      if (country === "cn") {
        existing.zh = item;
      } else if (!existing.en || country === "us") {
        existing.en = item;
      }
      if (releaseTs > existing.releaseTs) {
        existing.releaseTs = releaseTs;
      }
      byTrackId.set(id, existing);
    }
  }

  const sortedEntries = Array.from(byTrackId.entries()).sort(
    (a, b) => b[1].releaseTs - a[1].releaseTs
  );

  const products = sortedEntries.map(([trackId, entry]) =>
    buildAppStoreProduct(trackId, entry.en || entry.any, entry.zh)
  );

  return {
    source: "appstore_developer" as const,
    artistId,
    artistName: artistName || `Developer #${artistId}`,
    products,
    product: products[0] || null,
  };
}

async function importFromAppStoreApp(appId: string, urlCountry?: string) {
  const countries = Array.from(
    new Set([urlCountry?.toLowerCase(), "us", "cn"].filter(Boolean) as string[])
  );

  const countryResults = await Promise.all(
    countries.map(async (country) => ({
      country,
      results: await fetchITunesLookup(
        `https://itunes.apple.com/lookup?id=${encodeURIComponent(
          appId
        )}&country=${country}`
      ),
    }))
  );

  let enApp: ITunesResult | undefined;
  let zhApp: ITunesResult | undefined;

  for (const { country, results } of countryResults) {
    const app = results.find(
      (r) =>
        (r.wrapperType === "software" || r.kind === "software") &&
        r.trackName
    );
    if (!app) continue;
    if (country === "cn") {
      zhApp = app;
    } else if (!enApp || country === "us") {
      enApp = app;
    }
  }

  const primary = enApp || zhApp;
  if (!primary) {
    return null;
  }

  const product = buildAppStoreProduct(appId, enApp, zhApp);
  return {
    source: "appstore" as const,
    artistId: primary.artistId ? String(primary.artistId) : undefined,
    artistName: primary.artistName,
    developerUrl: primary.artistId
      ? `https://apps.apple.com/developer/id${primary.artistId}`
      : undefined,
    products: [product],
    product,
  };
}

function extractBestWebsiteIcon(html: string, baseUrl: string): string | null {
  const linkTags = html.match(/<link\b[^>]*>/gi) || [];
  const candidates: { href: string; priority: number }[] = [];

  for (const tag of linkTags) {
    const rel =
      tag.match(/\brel\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase() || "";
    if (!rel.includes("icon")) continue;
    const href = tag.match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1]?.trim();
    if (!href || href.startsWith("data:")) continue;

    let priority = 10;
    if (rel.includes("apple-touch-icon")) priority = 40;
    else if (href.toLowerCase().includes(".svg")) priority = 35;
    else if (href.toLowerCase().includes(".png")) priority = 25;
    else if (rel.includes("shortcut")) priority = 15;

    try {
      const resolved = new URL(href, baseUrl).toString();
      candidates.push({ href: resolved, priority });
    } catch {
      continue;
    }
  }

  candidates.sort((a, b) => b.priority - a.priority);
  return candidates[0]?.href || null;
}

function googleFaviconUrl(host: string): string {
  return `/api/favicon?domain=${encodeURIComponent(host)}`;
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
  let iconUrl: string | null = null;
  let coverImage: string | undefined;

  const safeSite = isSafePublicUrl(normalizedUrl);
  if (!safeSite) {
    return null;
  }

  try {
    const { response: res, finalUrl: resolvedSiteUrl } =
      await safeFetchPublicUrl(
        safeSite.toString(),
        {
          headers: { "User-Agent": "indiehackers.cv-importer/1.0" },
          signal: AbortSignal.timeout(6500),
        },
        3
      );
    if (res.ok) {
      const finalUrl = resolvedSiteUrl || normalizedUrl;
      const html = await res.text();
      const ogTitle =
        html.match(
          /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i
        )?.[1] ||
        html.match(
          /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i
        )?.[1] ||
        html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1];
      const ogDesc =
        html.match(
          /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i
        )?.[1] ||
        html.match(
          /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:description["']/i
        )?.[1] ||
        html.match(
          /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i
        )?.[1] ||
        html.match(
          /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i
        )?.[1];

      if (ogTitle) {
        title = ogTitle.split(/[|–—-]/)[0]?.trim().slice(0, 48) || title;
      }
      if (ogDesc) {
        description = ogDesc.trim().slice(0, 140);
      }

      iconUrl = extractBestWebsiteIcon(html, finalUrl);

      const rawOgImage =
        html.match(
          /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i
        )?.[1] ||
        html.match(
          /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i
        )?.[1] ||
        html.match(
          /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i
        )?.[1] ||
        html.match(
          /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image["']/i
        )?.[1];
      if (rawOgImage && !rawOgImage.startsWith("data:")) {
        try {
          const resolvedImg = new URL(rawOgImage.trim(), finalUrl).toString();
          if (/^https:\/\//i.test(resolvedImg)) {
            coverImage = resolvedImg;
          }
        } catch {
          // ignore malformed og:image
        }
      }
    }
  } catch {
    // keep clean hostname fallback
  }

  const product = {
    id: `web-${slugifyUsername(title)}-${Date.now().toString().slice(-4)}`,
    slug: slugifyUsername(title) || "product",
    name: title,
    tagline: { en: description, zh: description },
    url: normalizedUrl,
    coverImage,
    icon:
      iconUrl ||
      (host.includes(".") ? googleFaviconUrl(host) : pickEmojiForGenre("", `${title} ${description}`)),
    accentColor: "#10B981",
    status: "active" as const,
    mrr: 0,
    launchedYear: new Date().getFullYear(),
    techStack: ["Web", "SaaS"],
  };

  return {
    source: "website" as const,
    products: [product],
    product,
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
    `https://api.github.com/repos/${encodeURIComponent(
      owner
    )}/${encodeURIComponent(repo)}`,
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
    owner?: { avatar_url?: string };
  };

  const name = data.name || repo;
  const desc = (
    data.description || `Open-source indie project by ${owner}`
  ).slice(0, 140);
  const stack = [
    ...(data.language ? [data.language] : []),
    ...(Array.isArray(data.topics) ? data.topics.slice(0, 3) : []),
  ];

  const liveHomepage = data.homepage?.trim().startsWith("http")
    ? data.homepage.trim()
    : undefined;

  let icon =
    data.owner?.avatar_url ||
    pickEmojiForGenre(data.language, `${name} ${desc}`);

  if (liveHomepage) {
    const safeHomepage = isSafePublicUrl(liveHomepage);
    if (safeHomepage) {
      try {
        const host = safeHomepage.hostname.replace(/^www\./i, "");
        const { response: siteRes, finalUrl: resolvedHomeUrl } =
          await safeFetchPublicUrl(
            safeHomepage.toString(),
            {
              headers: { "User-Agent": "indiehackers.cv-importer/1.0" },
              signal: AbortSignal.timeout(4500),
            },
            2
          );
        if (siteRes.ok) {
          const html = await siteRes.text();
          icon =
            extractBestWebsiteIcon(html, resolvedHomeUrl || safeHomepage.toString()) ||
            googleFaviconUrl(host);
        } else if (host.includes(".")) {
          icon = googleFaviconUrl(host);
        }
      } catch {
        // keep owner avatar or emoji
      }
    }
  }

  const product = {
    id: `gh-${slugifyUsername(name)}-${Date.now().toString().slice(-4)}`,
    slug: slugifyUsername(name) || "repo",
    name,
    tagline: { en: desc, zh: desc },
    url: liveHomepage || data.html_url || `https://github.com/${owner}/${repo}`,
    coverImage: `https://opengraph.githubassets.com/1/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
    icon,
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
  };

  return {
    source: "github" as const,
    products: [product],
    product,
  };
}

export async function POST(request: Request) {
  const auth = await requireSignedInUser("Please sign in to import products.");
  if (!auth.ok) return auth.response;

  try {
    const parsed = ImportProductSchema.safeParse(
      await request.json().catch(() => null)
    );
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            "Please paste a valid App Store developer/app link, GitHub repo, or website URL.",
        },
        { status: 400 }
      );
    }

    const raw = parsed.data.url.trim();
    const normalized = raw.startsWith("http") ? raw : `https://${raw}`;

    // 1. Apple App Store Developer / Artist Page (Batch import all live published apps)
    const devMatch = normalized.match(
      /(?:apps|itunes)\.apple\.com\/(?:([a-z]{2})\/)?developer\/(?:[^/?#]+\/)?id(\d+)/i
    );
    if (devMatch?.[2]) {
      const result = await importFromAppStoreDeveloper(
        devMatch[2],
        devMatch[1]
      );
      if (result.products.length === 0) {
        return NextResponse.json(
          {
            error:
              "No live published apps found under this Apple Developer ID.",
          },
          { status: 404 }
        );
      }
      return NextResponse.json({
        ok: true,
        ...result,
        count: result.products.length,
      });
    }

    // 2. Single Apple App Store App URL (Published apps only)
    const appMatch = normalized.match(
      /(?:apps|itunes)\.apple\.com\/(?:([a-z]{2})\/)?(?:app\/)?(?:[^/?#]+\/)?id(\d+)/i
    );
    if (appMatch?.[2]) {
      const result = await importFromAppStoreApp(appMatch[2], appMatch[1]);
      if (!result) {
        return NextResponse.json(
          {
            error:
              "This App Store ID is not publicly released on the App Store yet (only live released apps are imported).",
          },
          { status: 404 }
        );
      }
      return NextResponse.json({ ok: true, ...result, count: 1 });
    }

    // 3. GitHub Repository URL
    const ghMatch = normalized.match(
      /^https?:\/\/(?:www\.)?github\.com\/([^/\s]+)\/([^/\s#?]+)/i
    );
    if (ghMatch?.[1] && ghMatch?.[2]) {
      const result = await importFromGithub(
        ghMatch[1],
        ghMatch[2].replace(/\.git$/i, "")
      );
      if (result) return NextResponse.json({ ok: true, ...result, count: 1 });
    }

    // 4. Any Live Website / Web SaaS URL (SSRF-protected)
    const safeUrl = isSafePublicUrl(normalized);
    if (!safeUrl) {
      return NextResponse.json(
        { error: "Please enter a valid public https:// website URL." },
        { status: 400 }
      );
    }
    const result = await importFromWebsite(safeUrl.toString());
    if (!result) {
      return NextResponse.json(
        { error: "Please enter a valid public https:// website URL." },
        { status: 400 }
      );
    }
    return NextResponse.json({ ok: true, ...result, count: 1 });
  } catch {
    return NextResponse.json(
      { error: "Failed to import product metadata from that URL." },
      { status: 500 }
    );
  }
}
