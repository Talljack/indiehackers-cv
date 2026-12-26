import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { getVerifiedProfileMeta, mergeVerifiedProfileMeta } from "@/lib/app-store";
import type { LaunchTrophy } from "@/types/profile";

const MAX_TROPHIES = 6;

function cleanText(input: unknown, maxLen: number): string {
  if (typeof input !== "string") return "";
  return input.replace(/[\r\n\t]+/g, " ").trim().slice(0, maxLen);
}

function humanizeSlug(slug: string): string {
  return slug
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .slice(0, 72);
}

async function resolveLaunchTrophy(
  rawUrl: string,
  customTitle?: string,
  customMetric?: string
): Promise<{ trophy?: LaunchTrophy; error?: string }> {
  let parsed: URL;
  try {
    const normalized = /^https?:\/\//i.test(rawUrl.trim())
      ? rawUrl.trim()
      : `https://${rawUrl.trim()}`;
    parsed = new URL(normalized);
  } catch {
    return { error: "Invalid URL format. Please paste a full https:// link." };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { error: "Only http(s) URLs are supported." };
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  const nowIso = new Date().toISOString();

  // 1. App Store (Apple Official iTunes Lookup JSON API — SSRF-safe ID extraction)
  if (host === "apps.apple.com" || host === "itunes.apple.com") {
    const idMatch = parsed.pathname.match(/id(\d{5,12})/i);
    if (!idMatch) {
      return {
        error: "Could not find App Store numeric ID (e.g. apps.apple.com/app/xxx/id123456789).",
      };
    }
    const appId = idMatch[1];
    const countryMatch = parsed.pathname.match(/^\/([a-z]{2})\//i);
    const country = countryMatch ? countryMatch[1].toLowerCase() : "us";

    const lookup = async (cc: string) => {
      const res = await fetch(
        `https://itunes.apple.com/lookup?id=${appId}&country=${cc}`,
        { signal: AbortSignal.timeout(5000) }
      );
      if (!res.ok) return null;
      const json = (await res.json()) as {
        resultCount?: number;
        results?: {
          trackName?: string;
          averageUserRating?: number;
          userRatingCount?: number;
          version?: string;
          primaryGenreName?: string;
          trackViewUrl?: string;
        }[];
      };
      return json.results?.[0] ?? null;
    };

    try {
      const app = (await lookup(country)) ?? (country !== "us" ? await lookup("us") : null);
      if (!app || !app.trackName) {
        return { error: "App Store app not found via Apple iTunes Lookup API." };
      }
      const rating = Number(app.averageUserRating ?? 0);
      const count = Number(app.userRatingCount ?? 0);
      const metricPrimary =
        count > 0 && rating > 0
          ? `★ ${rating.toFixed(1)} (${count.toLocaleString("en-US")})`
          : `v${app.version || "1.0"} · Live on App Store`;
      const metricSecondary = [
        app.version ? `v${app.version}` : "",
        app.primaryGenreName || "",
      ]
        .filter(Boolean)
        .join(" · ");

      return {
        trophy: {
          id: `appstore:${appId}`,
          platform: "appstore",
          title: cleanText(app.trackName, 72),
          url: `https://apps.apple.com/${country}/app/id${appId}`,
          metricPrimary,
          metricSecondary: metricSecondary || "App Store",
          verificationLevel: "api_verified",
          verifiedAt: nowIso,
        },
      };
    } catch {
      return { error: "Apple iTunes API timed out. Please retry in a moment." };
    }
  }

  // 2. Hacker News / Show HN (Official Firebase JSON API — SSRF-safe ID extraction)
  if (host === "news.ycombinator.com") {
    const itemId = parsed.searchParams.get("id");
    if (!itemId || !/^\d{4,12}$/.test(itemId)) {
      return {
        error: "Invalid Hacker News link (expected news.ycombinator.com/item?id=12345678).",
      };
    }
    try {
      const res = await fetch(
        `https://hacker-news.firebaseio.com/v0/item/${itemId}.json`,
        { signal: AbortSignal.timeout(5000) }
      );
      if (!res.ok) return { error: "Hacker News API returned an error." };
      const item = (await res.json()) as {
        id?: number;
        title?: string;
        score?: number;
        descendants?: number;
        type?: string;
      } | null;
      if (!item || !item.title) {
        return { error: "Hacker News post not found." };
      }
      const score = Number(item.score ?? 0);
      const comments = Number(item.descendants ?? 0);
      return {
        trophy: {
          id: `hn:${itemId}`,
          platform: "hackernews",
          title: cleanText(item.title, 80),
          url: `https://news.ycombinator.com/item?id=${itemId}`,
          metricPrimary: `${score.toLocaleString("en-US")} pts · ${comments.toLocaleString("en-US")} comments`,
          metricSecondary: item.title.toLowerCase().startsWith("show hn")
            ? "Show HN"
            : "Hacker News",
          verificationLevel: "api_verified",
          verifiedAt: nowIso,
        },
      };
    } catch {
      return { error: "Hacker News API timed out. Please retry." };
    }
  }

  // 3. Reddit (Public JSON API — SSRF-safe subreddit + post ID extraction)
  if (host === "reddit.com" || host === "old.reddit.com" || host === "m.reddit.com") {
    const match = parsed.pathname.match(/\/r\/([a-zA-Z0-9_]{2,32})\/comments\/([a-z0-9]{4,12})/i);
    if (!match) {
      return {
        error: "Invalid Reddit post URL (expected reddit.com/r/SideProject/comments/xxxxx/...).",
      };
    }
    const sub = match[1];
    const postId = match[2].toLowerCase();
    try {
      const res = await fetch(
        `https://www.reddit.com/r/${sub}/comments/${postId}.json?limit=1`,
        {
          headers: {
            "User-Agent": "indiehackers-cv/1.0 (+https://indiehackers.cv)",
          },
          signal: AbortSignal.timeout(5000),
        }
      );
      if (!res.ok) {
        return {
          trophy: {
            id: `reddit:${postId}`,
            platform: "reddit",
            title: cleanText(customTitle, 80) || `r/${sub} Launch Post`,
            url: `https://www.reddit.com/r/${sub}/comments/${postId}/`,
            metricPrimary: cleanText(customMetric, 42) || `r/${sub} Featured`,
            metricSecondary: `r/${sub}`,
            verificationLevel: "link_only",
            verifiedAt: nowIso,
          },
        };
      }
      const json = (await res.json()) as {
        data?: {
          children?: {
            data?: {
              title?: string;
              score?: number;
              num_comments?: number;
              subreddit_name_prefixed?: string;
            };
          }[];
        };
      }[];
      const post = json?.[0]?.data?.children?.[0]?.data;
      if (!post || !post.title) {
        return { error: "Reddit post not found." };
      }
      const score = Number(post.score ?? 0);
      const comments = Number(post.num_comments ?? 0);
      return {
        trophy: {
          id: `reddit:${postId}`,
          platform: "reddit",
          title: cleanText(post.title, 80),
          url: `https://www.reddit.com/r/${sub}/comments/${postId}/`,
          metricPrimary: `${score.toLocaleString("en-US")} upvotes · ${comments.toLocaleString("en-US")} comments`,
          metricSecondary: post.subreddit_name_prefixed || `r/${sub}`,
          verificationLevel: "api_verified",
          verifiedAt: nowIso,
        },
      };
    } catch {
      return { error: "Reddit API timed out. Please retry." };
    }
  }

  // 4. V2EX (Official Public JSON API — SSRF-safe topic ID extraction)
  if (host === "v2ex.com") {
    const match = parsed.pathname.match(/\/t\/(\d{4,10})/);
    if (!match) {
      return { error: "Invalid V2EX topic URL (expected v2ex.com/t/123456)." };
    }
    const topicId = match[1];
    try {
      const res = await fetch(
        `https://www.v2ex.com/api/topics/show.json?id=${topicId}`,
        {
          headers: { "User-Agent": "indiehackers-cv/1.0" },
          signal: AbortSignal.timeout(5000),
        }
      );
      if (!res.ok) return { error: "V2EX API returned an error." };
      const arr = (await res.json()) as {
        title?: string;
        replies?: number;
        node?: { title?: string };
      }[];
      const topic = Array.isArray(arr) ? arr[0] : null;
      if (!topic || !topic.title) {
        return { error: "V2EX topic not found." };
      }
      const replies = Number(topic.replies ?? 0);
      return {
        trophy: {
          id: `v2ex:${topicId}`,
          platform: "v2ex",
          title: cleanText(topic.title, 80),
          url: `https://www.v2ex.com/t/${topicId}`,
          metricPrimary: `${replies.toLocaleString("en-US")} replies`,
          metricSecondary: topic.node?.title ? `V2EX · ${topic.node.title}` : "V2EX",
          verificationLevel: "api_verified",
          verifiedAt: nowIso,
        },
      };
    } catch {
      return { error: "V2EX API timed out. Please retry." };
    }
  }

  // 5. Product Hunt (Official GraphQL if PRODUCTHUNT_TOKEN set; otherwise strict link_only — no HTML scraping)
  if (host === "producthunt.com") {
    const match = parsed.pathname.match(/^\/(posts|products)\/([a-zA-Z0-9-]{2,80})/);
    if (!match) {
      return {
        error: "Invalid Product Hunt URL (expected producthunt.com/posts/your-product).",
      };
    }
    const kind = match[1];
    const slug = match[2];
    const canonicalUrl = `https://www.producthunt.com/${kind}/${slug}`;
    const phToken = process.env.PRODUCTHUNT_TOKEN?.trim();

    if (phToken && kind === "posts") {
      try {
        const res = await fetch("https://api.producthunt.com/v2/api/graphql", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${phToken}`,
          },
          body: JSON.stringify({
            query: `query($slug: String!) {
              post(slug: $slug) {
                name
                tagline
                votesCount
                commentsCount
              }
            }`,
            variables: { slug },
          }),
          signal: AbortSignal.timeout(5000),
        });
        if (res.ok) {
          const json = (await res.json()) as {
            data?: {
              post?: {
                name?: string;
                tagline?: string;
                votesCount?: number;
                commentsCount?: number;
              };
            };
          };
          const post = json.data?.post;
          if (post?.name) {
            return {
              trophy: {
                id: `ph:${slug}`,
                platform: "producthunt",
                title: cleanText(post.name, 72),
                url: canonicalUrl,
                metricPrimary: `${Number(post.votesCount ?? 0).toLocaleString("en-US")} upvotes`,
                metricSecondary: customMetric
                  ? cleanText(customMetric, 42)
                  : `${Number(post.commentsCount ?? 0)} comments`,
                verificationLevel: "api_verified",
                verifiedAt: nowIso,
              },
            };
          }
        }
      } catch {
        // Fall through to link_only
      }
    }

    return {
      trophy: {
        id: `ph:${slug}`,
        platform: "producthunt",
        title: cleanText(customTitle, 72) || humanizeSlug(slug),
        url: canonicalUrl,
        metricPrimary: cleanText(customMetric, 42) || "Product Hunt Launch",
        metricSecondary: "Product Hunt",
        verificationLevel: "link_only",
        verifiedAt: nowIso,
      },
    };
  }

  // 6. X / Twitter (Strict status URL validation — link_only, no scraping)
  if (host === "x.com" || host === "twitter.com") {
    const match = parsed.pathname.match(/^\/([a-zA-Z0-9_]{1,20})\/status\/(\d{10,22})/);
    if (!match) {
      return {
        error: "Invalid X post URL (expected x.com/handle/status/1234567890).",
      };
    }
    const handle = match[1];
    const statusId = match[2];
    return {
      trophy: {
        id: `x:${statusId}`,
        platform: "x",
        title: cleanText(customTitle, 72) || `@${handle} Launch Post`,
        url: `https://x.com/${handle}/status/${statusId}`,
        metricPrimary: cleanText(customMetric, 42) || "Launch Thread on X",
        metricSecondary: `@${handle}`,
        verificationLevel: "link_only",
        verifiedAt: nowIso,
      },
    };
  }

  return {
    error:
      "Unsupported domain. Supported: App Store (apps.apple.com), Hacker News (news.ycombinator.com), Product Hunt (producthunt.com), Reddit, V2EX, and X (x.com).",
  };
}

async function getAuthedUsername(): Promise<{ username?: string; error?: NextResponse }> {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return {
      error: NextResponse.json({ error: "Auth not configured" }, { status: 503 }),
    };
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  const { data: profile } = await supabase
    .from("profiles")
    .select("username")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!profile?.username) {
    return {
      error: NextResponse.json(
        { error: "Please save your profile username first." },
        { status: 400 }
      ),
    };
  }
  return { username: String(profile.username).toLowerCase() };
}

export async function GET() {
  const { username, error } = await getAuthedUsername();
  if (error || !username) return error!;
  const meta = await getVerifiedProfileMeta(username);
  return NextResponse.json({
    ok: true,
    launchTrophies: meta?.launchTrophies ?? [],
  });
}

export async function POST(req: NextRequest) {
  const { username, error } = await getAuthedUsername();
  if (error || !username) return error!;

  const body = (await req.json().catch(() => ({}))) as {
    url?: string;
    customTitle?: string;
    customMetric?: string;
  };

  if (!body.url || typeof body.url !== "string" || !body.url.trim()) {
    return NextResponse.json({ error: "Please paste a launch URL." }, { status: 400 });
  }

  const resolved = await resolveLaunchTrophy(body.url, body.customTitle, body.customMetric);
  if (resolved.error || !resolved.trophy) {
    return NextResponse.json(
      { error: resolved.error || "Failed to verify launch link." },
      { status: 400 }
    );
  }

  const meta = await getVerifiedProfileMeta(username);
  const existing = Array.isArray(meta?.launchTrophies) ? meta.launchTrophies : [];
  const filtered = existing.filter(
    (item) => item.id !== resolved.trophy!.id && item.url !== resolved.trophy!.url
  );

  if (filtered.length >= MAX_TROPHIES) {
    return NextResponse.json(
      { error: `Maximum ${MAX_TROPHIES} launch trophies allowed. Remove one first.` },
      { status: 400 }
    );
  }

  const nextTrophies = [resolved.trophy, ...filtered];
  await mergeVerifiedProfileMeta(username, { launchTrophies: nextTrophies });

  return NextResponse.json({
    ok: true,
    trophy: resolved.trophy,
    launchTrophies: nextTrophies,
  });
}

export async function DELETE(req: NextRequest) {
  const { username, error } = await getAuthedUsername();
  if (error || !username) return error!;

  const idFromQuery = req.nextUrl.searchParams.get("id");
  const body = (await req.json().catch(() => ({}))) as { id?: string };
  const targetId = idFromQuery || body.id;
  if (!targetId) {
    return NextResponse.json({ error: "Missing trophy id" }, { status: 400 });
  }

  const meta = await getVerifiedProfileMeta(username);
  const existing = Array.isArray(meta?.launchTrophies) ? meta.launchTrophies : [];
  const nextTrophies = existing.filter((t) => t.id !== targetId);
  await mergeVerifiedProfileMeta(username, { launchTrophies: nextTrophies });

  return NextResponse.json({
    ok: true,
    launchTrophies: nextTrophies,
  });
}
