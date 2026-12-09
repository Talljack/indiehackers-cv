export type AnalyticsEventType = "view" | "product_click" | "share_click";

export interface LocalAnalyticsEvent {
  username: string;
  eventType: AnalyticsEventType;
  targetId?: string;
  targetLabel?: string;
  createdAt: string;
}

export interface AnalyticsSummary {
  views7d: number;
  productClicks7d: number;
  shareClicks7d: number;
  ctr: number;
  daily: { date: string; views: number; clicks: number }[];
  topProducts: { id: string; label: string; clicks: number }[];
  source: "supabase" | "local";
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
  const payload: LocalAnalyticsEvent = {
    username: normalizedUsername,
    eventType: params.eventType,
    targetId: params.targetId,
    targetLabel: params.targetLabel,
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
        referrer:
          typeof document !== "undefined" ? document.referrer || undefined : undefined,
      }),
      keepalive: true,
    });
  } catch {
    // non-blocking analytics
  }
}

export function aggregateAnalyticsEvents(
  events: LocalAnalyticsEvent[],
  source: "supabase" | "local"
): AnalyticsSummary {
  const now = new Date();
  const days: { key: string; label: string; views: number; clicks: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    days.push({ key, label, views: 0, clicks: 0 });
  }
  const dayMap = new Map(days.map((d) => [d.key, d]));

  let views7d = 0;
  let productClicks7d = 0;
  let shareClicks7d = 0;
  const productCounts = new Map<string, { id: string; label: string; clicks: number }>();

  for (const ev of events) {
    const dayKey = ev.createdAt.slice(0, 10);
    const bucket = dayMap.get(dayKey);
    if (!bucket) continue;

    if (ev.eventType === "view") {
      views7d += 1;
      bucket.views += 1;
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

  return {
    views7d,
    productClicks7d,
    shareClicks7d,
    ctr,
    daily: days.map((d) => ({ date: d.label, views: d.views, clicks: d.clicks })),
    topProducts,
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
