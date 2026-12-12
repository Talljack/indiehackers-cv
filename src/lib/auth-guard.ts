import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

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
 * and IPv6 local addresses.
 */
export function isSafePublicUrl(raw: string): URL | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
    if (!host || !host.includes(".")) return null;
    if (
      host === "localhost" ||
      host === "0.0.0.0" ||
      host === "127.0.0.1" ||
      host === "::1" ||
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
      host.endsWith(".internal")
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
