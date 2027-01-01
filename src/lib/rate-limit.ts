import { getServiceSupabase } from "@/lib/billing";

export interface RateLimitResult {
  allowed: boolean;
  count: number;
  limit: number;
  remaining: number;
  resetAt: string;
  backend: "supabase" | "memory";
}

interface MemoryBucket {
  count: number;
  resetAtMs: number;
}

const memoryBuckets = new Map<string, MemoryBucket>();

function consumeMemoryRateLimit(
  bucketKey: string,
  limit: number,
  windowSeconds: number
): RateLimitResult {
  const now = Date.now();
  if (memoryBuckets.size > 4000) {
    for (const [k, v] of memoryBuckets) {
      if (v.resetAtMs <= now) memoryBuckets.delete(k);
    }
  }
  const existing = memoryBuckets.get(bucketKey);
  if (!existing || existing.resetAtMs <= now) {
    const resetAtMs = now + windowSeconds * 1000;
    memoryBuckets.set(bucketKey, { count: 1, resetAtMs });
    return {
      allowed: true,
      count: 1,
      limit,
      remaining: Math.max(0, limit - 1),
      resetAt: new Date(resetAtMs).toISOString(),
      backend: "memory",
    };
  }
  const nextCount = existing.count + 1;
  existing.count = nextCount;
  return {
    allowed: nextCount <= limit,
    count: nextCount,
    limit,
    remaining: Math.max(0, limit - nextCount),
    resetAt: new Date(existing.resetAtMs).toISOString(),
    backend: "memory",
  };
}

/**
 * Extract best-effort client IP from reverse proxy headers.
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

/**
 * Persistent serverless-safe rate limiter backed by Supabase Postgres RPC
 * (`increment_rate_limit`), with automatic graceful fallback to in-memory
 * buckets when the DB table/RPC is unavailable (e.g. local dev or tests).
 */
export async function consumeRateLimit(params: {
  scope: string;
  key: string;
  limit: number;
  windowSeconds: number;
}): Promise<RateLimitResult> {
  const { scope, key, limit, windowSeconds } = params;
  const safeLimit = Math.max(1, Math.floor(limit));
  const safeWindow = Math.max(10, Math.floor(windowSeconds));
  const bucketKey = `${scope}:${key}`.slice(0, 180);

  const admin = getServiceSupabase();
  if (admin) {
    try {
      const { data, error } = await admin.rpc("increment_rate_limit", {
        p_key: bucketKey,
        p_window_seconds: safeWindow,
      });
      if (!error && data) {
        const row = Array.isArray(data) ? data[0] : data;
        const count = Number(row?.current_count ?? row?.count ?? 0);
        const resetAt =
          typeof row?.reset_at === "string"
            ? row.reset_at
            : new Date(Date.now() + safeWindow * 1000).toISOString();
        if (count > 0) {
          return {
            allowed: count <= safeLimit,
            count,
            limit: safeLimit,
            remaining: Math.max(0, safeLimit - count),
            resetAt,
            backend: "supabase",
          };
        }
      }
    } catch {
      // Fall through to in-memory fallback if table/RPC not yet migrated
    }
  }

  return consumeMemoryRateLimit(bucketKey, safeLimit, safeWindow);
}

/** For unit tests only */
export function _resetMemoryRateLimitsForTest() {
  memoryBuckets.clear();
}
