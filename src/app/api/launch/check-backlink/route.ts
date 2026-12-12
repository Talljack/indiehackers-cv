import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSignedInUser } from "@/lib/auth-guard";

const CheckSchema = z.object({
  directoryUrl: z.string().url().max(400),
  targetDomain: z.string().min(3).max(180),
});

function isSafePublicUrl(raw: string): URL | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "::1" ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      host.endsWith(".local")
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const auth = await requireSignedInUser("Please sign in to check backlinks.");
  if (!auth.ok) return auth.response;

  try {
    const parsed = CheckSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide a valid directory listing URL and your domain." },
        { status: 400 }
      );
    }

    const safeUrl = isSafePublicUrl(parsed.data.directoryUrl);
    if (!safeUrl) {
      return NextResponse.json(
        { error: "Invalid public URL." },
        { status: 400 }
      );
    }

    const cleanDomain = parsed.data.targetDomain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .split("/")[0];

    const res = await fetch(safeUrl.toString(), {
      headers: { "User-Agent": "indiehackers.cv-backlink-checker/1.0" },
      signal: AbortSignal.timeout(9000),
    });

    if (!res.ok) {
      return NextResponse.json({
        ok: true,
        live: false,
        isDoFollow: false,
        statusCode: res.status,
      });
    }

    const html = (await res.text()).slice(0, 300_000);
    const anchorRegex = /<a\b[^>]*href=["']([^"']+)["'][^>]*>/gi;
    let live = false;
    let isDoFollow = false;

    for (const match of html.matchAll(anchorRegex)) {
      const fullTag = match[0];
      const href = (match[1] || "").toLowerCase();
      if (href.includes(cleanDomain)) {
        live = true;
        const relMatch = /rel=["']([^"']+)["']/i.exec(fullTag);
        const relVal = (relMatch?.[1] || "").toLowerCase();
        if (!relVal.includes("nofollow") && !relVal.includes("ugc")) {
          isDoFollow = true;
          break;
        }
      }
    }

    return NextResponse.json({
      ok: true,
      live,
      isDoFollow,
      statusCode: res.status,
      domain: cleanDomain,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to fetch that URL right now." },
      { status: 502 }
    );
  }
}
