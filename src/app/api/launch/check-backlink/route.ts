import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminEmail } from "@/lib/admin";
import { requireSignedInUser } from "@/lib/auth-guard";
import { getViewerPlan } from "@/lib/stories";

const FREE_BACKLINK_CHECKS_DAILY = 2;
const dailyBacklinkUsage = new Map<string, number>();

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

  const [viewerPlan, isAdmin] = await Promise.all([
    getViewerPlan(),
    Promise.resolve(isAdminEmail(auth.email)),
  ]);
  const isPro = viewerPlan === "pro" || viewerPlan === "lifetime" || isAdmin;
  const todayKey = `${auth.userId}:${new Date().toISOString().slice(0, 10)}`;
  const used = dailyBacklinkUsage.get(todayKey) || 0;
  if (!isPro && used >= FREE_BACKLINK_CHECKS_DAILY) {
    return NextResponse.json(
      {
        error:
          "Free tier includes 2 DoFollow backlink checks/day. Upgrade to Pro ($5/mo or $39 Lifetime) for unlimited checks.",
        requiresPro: true,
      },
      { status: 402 }
    );
  }
  if (!isPro) {
    dailyBacklinkUsage.set(todayKey, used + 1);
  }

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
