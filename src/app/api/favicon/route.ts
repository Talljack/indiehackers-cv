import { NextResponse } from "next/server";

export const runtime = "nodejs";

const VALID_DOMAIN_RE =
  /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;

const BLOCKED_SUFFIXES = [".local", ".internal", ".localhost", ".arpa"];

function sanitizeDomain(raw: string | null): string | null {
  if (!raw) return null;
  const host = raw.trim().toLowerCase().replace(/^https?:\/\//, "").split("/")[0];
  if (!host || host.length > 253) return null;
  if (!VALID_DOMAIN_RE.test(host)) return null;
  if (/^\d+(?:\.\d+)+$/.test(host)) return null;
  if (BLOCKED_SUFFIXES.some((s) => host.endsWith(s))) return null;
  return host;
}

async function fetchIcon(url: string): Promise<{ body: ArrayBuffer; contentType: string } | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "indiehackers.cv-favicon-proxy/1.0",
        Accept: "image/*,*/*;q=0.8",
      },
      next: { revalidate: 604800 },
    });
    if (!res.ok) return null;
    const contentType = (res.headers.get("content-type") || "image/png").split(";")[0].trim();
    if (!contentType.startsWith("image/")) return null;
    const body = await res.arrayBuffer();
    if (body.byteLength < 64 || body.byteLength > 512 * 1024) return null;
    return { body, contentType };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const host = sanitizeDomain(searchParams.get("domain"));
  if (!host) {
    return new NextResponse(null, { status: 400 });
  }

  const sources = [
    `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`,
    `https://icons.duckduckgo.com/ip3/${encodeURIComponent(host)}.ico`,
  ];

  for (const src of sources) {
    const result = await fetchIcon(src);
    if (result) {
      return new NextResponse(result.body, {
        status: 200,
        headers: {
          "Content-Type": result.contentType,
          "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }
  }

  return new NextResponse(null, {
    status: 404,
    headers: {
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
