export type AnalyticsEventType = "view" | "product_click" | "share_click";

export interface LocalAnalyticsEvent {
  username: string;
  eventType: AnalyticsEventType;
  targetId?: string;
  targetLabel?: string;
  referrer?: string;
  createdAt: string;
}

export interface AnalyticsSummary {
  views7d: number;
  productClicks7d: number;
  shareClicks7d: number;
  ctr: number;
  daily: { date: string; views: number; clicks: number }[];
  topProducts: { id: string; label: string; clicks: number }[];
  topReferrers: { source: string; views: number; pct: number }[];
  source: "supabase" | "local";
}

function classifyReferrer(raw?: string): string {
  if (!raw || !raw.trim()) return "Direct / Bookmark";
  const lower = raw.trim().toLowerCase();
  if (lower === "widget" || lower.includes("ref=widget")) return "Embedded Widget";
  if (lower === "badge" || lower.includes("ref=badge")) return "GitHub / SVG Badge";
  try {
    const host = new URL(lower.startsWith("http") ? lower : `https://${lower}`)
      .hostname.replace(/^www\./, "");
    if (host.includes("indiehackers.cv") || host === "localhost") {
      return "indiehackers.cv Directory";
    }
    if (host === "t.co" || host.endsWith("x.com") || host.endsWith("twitter.com")) {
      return "X / Twitter";
    }
    if (host.endsWith("github.com") || host.endsWith("github.io")) {
      return "GitHub";
    }
    if (
      host.includes("google.") ||
      host.includes("bing.") ||
      host.includes("duckduckgo.") ||
      host.includes("baidu.")
    ) {
      return "Search Engine";
    }
    if (host.includes("v2ex.com")) return "V2EX";
    if (host.includes("okjike.com")) return "Jike / 即刻";
    if (host.includes("xiaohongshu.com") || host.includes("xhslink.com")) return "Xiaohongshu / 小红书";
    if (host.includes("linkedin.com")) return "LinkedIn";
    if (host.includes("youtube.com") || host.includes("youtu.be")) return "YouTube";
    if (host.includes("bilibili.com") || host.includes("b23.tv")) return "Bilibili / B站";
    if (host.includes("apps.apple.com")) return "App Store";
    if (host.includes("news.ycombinator.com")) return "Hacker News";
    if (host.includes("reddit.com")) return "Reddit";
    if (host.includes("producthunt.com")) return "Product Hunt";
    return host;
  } catch {
    return "Direct / Bookmark";
  }
}

const LOCAL_ANALYTICS_KEY = "ihcv_analytics_events_v1";

export function recordLocalAnalyticsEvent(event: LocalAnalyticsEvent) {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(LOCAL_ANALYTICS_KEY);
    const list: LocalAnalyticsEvent[] = raw ? JSON.parse(raw) : [];
    list.push(event);
    // Keep last 500 events locally
    const trimmed = list.slice(-500);
    localStorage.setItem(LOCAL_ANALYTICS_KEY, JSON.stringify(trimmed));
  } catch {
    // ignore storage quota errors
  }
}

export async function trackProfileEvent(params: {
  username: string;
  eventType: AnalyticsEventType;
  targetId?: string;
  targetLabel?: string;
}) {
  const normalizedUsername = params.username.toLowerCase();
  let effectiveReferrer: string | undefined;
  if (typeof window !== "undefined") {
    const refParam = new URLSearchParams(window.location.search).get("ref");
    if (refParam === "widget" || refParam === "badge") {
      effectiveReferrer = refParam;
    } else if (typeof document !== "undefined" && document.referrer) {
      effectiveReferrer = document.referrer;
    }
  }
  const payload: LocalAnalyticsEvent = {
    username: normalizedUsername,
    eventType: params.eventType,
    targetId: params.targetId,
    targetLabel: params.targetLabel,
    referrer: effectiveReferrer,
    createdAt: new Date().toISOString(),
  };

  recordLocalAnalyticsEvent(payload);

  try {
    await fetch("/api/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: normalizedUsername,
        eventType: params.eventType,
        targetId: params.targetId,
        targetLabel: params.targetLabel,
        referrer: effectiveReferrer,
      }),
      keepalive: true,
    });
  } catch {
    // non-blocking analytics
  }
}

export function aggregateAnalyticsEvents(
  events: LocalAnalyticsEvent[],
  source: "supabase" | "local",
  windowDays = 7
): AnalyticsSummary {
  const now = new Date();
  const days: { key: string; label: string; views: number; clicks: number }[] = [];
  for (let i = windowDays - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const label = `${d.getMonth() + 1}/${d.getDate()}`;
    days.push({ key, label, views: 0, clicks: 0 });
  }
  const dayMap = new Map(days.map((d) => [d.key, d]));

  let views7d = 0;
  let productClicks7d = 0;
  let shareClicks7d = 0;
  const productCounts = new Map<string, { id: string; label: string; clicks: number }>();
  const referrerCounts = new Map<string, number>();

  for (const ev of events) {
    const dayKey = ev.createdAt.slice(0, 10);
    const bucket = dayMap.get(dayKey);
    if (!bucket) continue;

    if (ev.eventType === "view") {
      views7d += 1;
      bucket.views += 1;
      const src = classifyReferrer(ev.referrer);
      referrerCounts.set(src, (referrerCounts.get(src) ?? 0) + 1);
    } else if (ev.eventType === "product_click") {
      productClicks7d += 1;
      bucket.clicks += 1;
      const key = ev.targetId || ev.targetLabel || "product";
      const prev = productCounts.get(key);
      if (prev) {
        prev.clicks += 1;
      } else {
        productCounts.set(key, {
          id: key,
          label: ev.targetLabel || ev.targetId || "Product",
          clicks: 1,
        });
      }
    } else if (ev.eventType === "share_click") {
      shareClicks7d += 1;
    }
  }

  const ctr = views7d > 0 ? Math.round((productClicks7d / views7d) * 1000) / 10 : 0;
  const topProducts = Array.from(productCounts.values())
    .sort((a, b) => b.clicks - a.clicks)
    .slice(0, 5);
  const topReferrers = Array.from(referrerCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([sourceLabel, count]) => ({
      source: sourceLabel,
      views: count,
      pct: views7d > 0 ? Math.round((count / views7d) * 100) : 0,
    }));

  return {
    views7d,
    productClicks7d,
    shareClicks7d,
    ctr,
    daily: days.map((d) => ({ date: d.label, views: d.views, clicks: d.clicks })),
    topProducts,
    topReferrers,
    source,
  };
}

export function getLocalAnalyticsSummary(username: string): AnalyticsSummary {
  if (typeof window === "undefined") {
    return aggregateAnalyticsEvents([], "local");
  }
  try {
    const raw = localStorage.getItem(LOCAL_ANALYTICS_KEY);
    const list: LocalAnalyticsEvent[] = raw ? JSON.parse(raw) : [];
    const target = username.toLowerCase();
    const matching = list.filter((ev) => ev.username.toLowerCase() === target);
    return aggregateAnalyticsEvents(matching, "local");
  } catch {
    return aggregateAnalyticsEvents([], "local");
  }
}
