import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { getServiceSupabase } from "@/lib/billing";
import { mergeVerifiedProfileMeta } from "@/lib/app-store";
import type { RevenueSource } from "@/types/profile";

export const VALID_USERNAME_RE = /^[a-z0-9][a-z0-9_-]{1,31}$/;

export const RESERVED_USERNAMES = new Set([
  "admin", "api", "app", "auth", "about", "account", "blog", "billing",
  "dashboard", "docs", "for-sale", "help", "icon", "launch", "login",
  "logout", "me", "new", "opengraph-image", "pricing", "privacy", "profile",
  "refund", "robots", "root", "settings", "signin", "signup", "sitemap",
  "sponsor", "static", "stories", "submit", "support", "terms", "www",
  "indiehackers", "indiehackers-cv", "official", "team", "wp-admin",
  "wp-login", "favicon", "skill", "assets", "_next",
]);

export function safeDecodeParam(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export function isValidPublicHandle(raw: string): boolean {
  const clean = raw.trim().toLowerCase();
  if (!VALID_USERNAME_RE.test(clean)) return false;
  if (RESERVED_USERNAMES.has(clean)) return false;
  if (clean.startsWith("wp-")) return false;
  return true;
}

export async function requireSignedInUser(
  message = "Please sign in first."
): Promise<
  | { ok: true; userId: string; email: string | null }
  | { ok: false; response: NextResponse }
> {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication is not configured." },
        { status: 503 }
      ),
    };
  }

  const { data } = await supabase.auth.getUser();
  if (!data?.user) {
    return {
      ok: false,
      response: NextResponse.json({ error: message }, { status: 401 }),
    };
  }

  return {
    ok: true,
    userId: data.user.id,
    email: data.user.email ?? null,
  };
}

/**
 * Blocks SSRF targets: non-http(s) protocols, localhost, loopback,
 * RFC1918 private networks, link-local / cloud metadata (169.254.*),
 * CGNAT (100.64/10), IPv4-mapped IPv6 (::ffff:), and IPv6 local addresses.
 */
export function isSafePublicUrl(raw: string): URL | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
    if (!host) return null;
    if (
      host === "localhost" ||
      host === "0.0.0.0" ||
      host === "127.0.0.1" ||
      host === "::" ||
      host === "::1" ||
      host.startsWith("::ffff:") ||
      host.startsWith("0.") ||
      host.startsWith("127.") ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(host) ||
      host.startsWith("fc") ||
      host.startsWith("fd") ||
      host.startsWith("fe80") ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      host.endsWith(".localhost") ||
      host.endsWith(".arpa") ||
      !host.includes(".")
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Redirect-safe public URL fetcher: validates the initial URL and every
 * 30x Location redirect hop against `isSafePublicUrl()` to prevent redirect-based SSRF.
 */
export async function safeFetchPublicUrl(
  rawUrl: string,
  init: RequestInit = {},
  maxRedirects = 3
): Promise<{ response: Response; finalUrl: string }> {
  let current = isSafePublicUrl(rawUrl);
  if (!current) {
    throw new Error("Blocked unsafe or non-public URL.");
  }

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const res = await fetch(current.toString(), {
      ...init,
      redirect: "manual",
    });

    if (
      res.status >= 300 &&
      res.status < 400 &&
      res.headers.get("location")
    ) {
      if (hop === maxRedirects) {
        throw new Error("Too many redirects.");
      }
      const loc = res.headers.get("location")!;
      const resolved = new URL(loc, current).toString();
      const nextSafe = isSafePublicUrl(resolved);
      if (!nextSafe) {
        throw new Error("Blocked redirect to unsafe internal URL.");
      }
      current = nextSafe;
      continue;
    }

    return { response: res, finalUrl: current.toString() };
  }

  throw new Error("Redirect resolution failed.");
}

const ZERO_DECIMAL_CURRENCIES = new Set([
  "jpy", "krw", "vnd", "clp", "pyg", "ugx", "bif",
  "djf", "gnf", "kmf", "mga", "rwf", "xaf", "xof", "xpf",
]);

const FX_TO_USD: Record<string, number> = {
  usd: 1,
  eur: 1.08,
  gbp: 1.27,
  cad: 0.72,
  aud: 0.65,
  sgd: 0.74,
  hkd: 0.128,
  cny: 0.138,
  jpy: 0.0065,
  krw: 0.00072,
  inr: 0.012,
  chf: 1.13,
  nzd: 0.6,
};

export function amountToUsd(amountMinorOrMajor: number, currency = "usd"): number {
  const c = (currency || "usd").toLowerCase();
  const divisor = ZERO_DECIMAL_CURRENCIES.has(c) ? 1 : 100;
  const fx = FX_TO_USD[c] ?? 1;
  return (amountMinorOrMajor / divisor) * fx;
}

export async function persistVerifiedMakerRevenue(params: {
  userId: string;
  revenueSource: Exclude<RevenueSource, "public_reported">;
  mrrUsd: number;
  verifiedAt: string;
}): Promise<void> {
  const admin = getServiceSupabase();
  if (!admin) return;
  const { data: prof } = await admin
    .from("profiles")
    .select("username")
    .eq("user_id", params.userId)
    .maybeSingle();

  await admin
    .from("profiles")
    .update({
      revenue_source: params.revenueSource,
      total_mrr: params.mrrUsd,
    })
    .eq("user_id", params.userId);

  if (prof?.username) {
    await mergeVerifiedProfileMeta(String(prof.username).toLowerCase(), {
      verifiedAt: params.verifiedAt,
      source: params.revenueSource,
    });
  }
}
