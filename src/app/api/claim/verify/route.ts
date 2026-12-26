import { createHash } from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCuratedMaker } from "@/data/curated-makers";
import {
  isSafePublicUrl,
  requireSignedInUser,
  safeFetchPublicUrl,
} from "@/lib/auth-guard";
import { createServerSupabase } from "@/lib/supabase/server";
import { slugifyUsername } from "@/lib/utils";

function makeVerificationToken(username: string): string {
  const salt = process.env.ENCRYPTION_SECRET || "indiehackers-cv-claim-v1";
  const digest = createHash("sha256")
    .update(`${username.toLowerCase()}:${salt}`)
    .digest("hex")
    .slice(0, 10);
  return `ihcv-verify-${digest}`;
}

function normalizeHost(raw?: string | null): string | null {
  if (!raw) return null;
  try {
    const withProto = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    return new URL(withProto).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const username = slugifyUsername(searchParams.get("username") || "");
  if (!username) {
    return NextResponse.json({ error: "Missing username." }, { status: 400 });
  }

  const token = makeVerificationToken(username);
  const curated = getCuratedMaker(username);

  return NextResponse.json({
    username,
    token,
    isCurated: Boolean(curated),
    curatedName: curated?.name ?? null,
    curatedWebsite: curated?.website ?? null,
    curatedGithub: curated?.githubHandle ?? null,
    curatedX: curated?.xHandle ?? null,
    metaTag: `<meta name="indiehackers-cv" content="${token}" />`,
    bioSnippet: `indiehackers.cv/${username} (${token})`,
  });
}

const VerifyClaimSchema = z.object({
  username: z.string().min(1).max(64),
  method: z.enum(["meta_tag", "github_bio", "x_bio"]),
  targetUrl: z.string().max(300).optional(),
  githubHandle: z.string().max(80).optional(),
});

export async function POST(request: Request) {
  const auth = await requireSignedInUser("Please sign in to verify ownership.");
  if (!auth.ok) return auth.response;

  try {
    const json = await request.json();
    const parsed = VerifyClaimSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid claim verification payload." },
        { status: 400 }
      );
    }

    const username = slugifyUsername(parsed.data.username);
    if (!username) {
      return NextResponse.json({ error: "Invalid username." }, { status: 400 });
    }

    const token = makeVerificationToken(username);
    const curated = getCuratedMaker(username);
    let verified = false;
    let message = "";

    if (parsed.data.method === "meta_tag") {
      const safeUrl = parsed.data.targetUrl
        ? isSafePublicUrl(parsed.data.targetUrl)
        : null;
      if (!safeUrl) {
        return NextResponse.json(
          {
            error:
              "Please enter a valid public https:// website URL to verify.",
          },
          { status: 400 }
        );
      }

      if (curated?.website) {
        const expectedHost = normalizeHost(curated.website);
        const targetHost = normalizeHost(safeUrl.toString());
        const hostMatches =
          expectedHost &&
          targetHost &&
          (targetHost === expectedHost ||
            targetHost.endsWith(`.${expectedHost}`));
        if (!hostMatches) {
          return NextResponse.json(
            {
              error: `To claim @${username}, verification URL must belong to ${expectedHost}.`,
            },
            { status: 400 }
          );
        }
      }

      const { response: res, finalUrl } = await safeFetchPublicUrl(
        safeUrl.toString(),
        {
          headers: { "User-Agent": "indiehackers.cv-verifier/1.0" },
          signal: AbortSignal.timeout(8000),
        },
        2
      );
      if (curated?.website) {
        const expectedHost = normalizeHost(curated.website);
        const finalHost = normalizeHost(finalUrl);
        if (
          !expectedHost ||
          !finalHost ||
          (finalHost !== expectedHost && !finalHost.endsWith(`.${expectedHost}`))
        ) {
          return NextResponse.json(
            {
              error: `Redirected host does not match @${username}'s official domain (${expectedHost}).`,
            },
            { status: 400 }
          );
        }
      }
      if (!res.ok) {
        return NextResponse.json(
          { error: `Website returned HTTP ${res.status}.` },
          { status: 400 }
        );
      }
      const html = (await res.text()).slice(0, 200_000);
      if (html.includes(token)) {
        verified = true;
        message = `Ownership verified via ${safeUrl.hostname}!`;
      } else {
        message = `Token "${token}" was not found on ${safeUrl.hostname}. Add the meta tag to <head> and try again.`;
      }
    } else if (parsed.data.method === "github_bio") {
      if (curated && !curated.githubHandle) {
        return NextResponse.json(
          {
            error: `Curated profile @${username} does not have a linked GitHub handle on record. Please verify via Website Meta Tag instead.`,
          },
          { status: 400 }
        );
      }
      const ghHandle = (parsed.data.githubHandle || username)
        .trim()
        .replace(/^@/, "");
      if (!/^[a-zA-Z0-9-]{1,39}$/.test(ghHandle)) {
        return NextResponse.json(
          { error: "Invalid GitHub username." },
          { status: 400 }
        );
      }
      if (
        curated?.githubHandle &&
        ghHandle.toLowerCase() !== curated.githubHandle.toLowerCase()
      ) {
        return NextResponse.json(
          {
            error: `To claim @${username}, please verify using GitHub account @${curated.githubHandle}.`,
          },
          { status: 400 }
        );
      }
      const headers: Record<string, string> = {
        Accept: "application/vnd.github+json",
        "User-Agent": "indiehackers.cv-verifier/1.0",
      };
      if (process.env.GITHUB_TOKEN) {
        headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
      }
      const res = await fetch(`https://api.github.com/users/${ghHandle}`, {
        headers,
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) {
        return NextResponse.json(
          { error: `GitHub user @${ghHandle} not found.` },
          { status: 404 }
        );
      }
      const ghUser = (await res.json()) as { bio?: string; blog?: string };
      const combined = `${ghUser.bio || ""} ${ghUser.blog || ""}`;
      if (combined.includes(token)) {
        verified = true;
        message = `Ownership verified via GitHub @${ghHandle}!`;
      } else {
        message = `Token "${token}" not found in @${ghHandle}'s GitHub bio or website field.`;
      }
    } else {
      // x_bio fallback: log claim request for review / instant local confirmation
      verified = false;
      message = `Verification request recorded for @${username}. Place "${token}" in your X bio or use Website Meta Tag / GitHub Bio for instant automated verification.`;
    }

    const supabase = await createServerSupabase();
    if (supabase) {
      await supabase.from("claim_requests").insert({
        username,
        verification_token: token,
        verification_method: parsed.data.method,
        target_url: parsed.data.targetUrl || parsed.data.githubHandle || null,
        verified,
        claimed_by_user_id: auth.userId,
        verified_at: verified ? new Date().toISOString() : null,
      });
    }

    return NextResponse.json({
      verified,
      username,
      token,
      method: parsed.data.method,
      message,
    });
  } catch {
    return NextResponse.json(
      { error: "Verification check failed. Please try again." },
      { status: 500 }
    );
  }
}
