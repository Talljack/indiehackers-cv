import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";
import { getAdminEmails } from "@/lib/admin";
import { isSafePublicUrl } from "@/lib/auth-guard";
import { getServiceSupabase } from "@/lib/billing";
import {
  sendSubmissionAlertEmail,
  sendSubmissionReceiptEmail,
} from "@/lib/email";
import { slugifyUsername } from "@/lib/utils";

const SubmitSchema = z.object({
  makerName: z.string().min(2).max(80),
  username: z.string().min(2).max(40),
  website: z.string().max(240).optional(),
  xHandle: z.string().max(60).optional(),
  githubHandle: z.string().max(60).optional(),
  mrrEstimate: z.string().max(60).optional(),
  storyPitch: z.string().min(10).max(1500),
  submittedBy: z.string().max(80).optional(),
  companyFax: z.string().max(120).optional(), // Honeypot trap for form bots
  locale: z.enum(["zh", "en"]).optional(),
});

const MULTI_TENANT_HOSTS = new Set([
  "github.com",
  "gitlab.com",
  "apps.apple.com",
  "play.google.com",
  "chromewebstore.google.com",
  "npmjs.com",
  "producthunt.com",
  "x.com",
  "twitter.com",
]);

const IP_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const MAX_SUBMISSIONS_PER_IP_HOUR = 2;
const MAX_SUBMISSIONS_PER_CONTACT_24H = 2;
const DOMAIN_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const ADMIN_EMAIL_HOURLY_CAP = 5;

const ipSubmissionTimestamps = new Map<string, number[]>();

function getClientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) {
    const first = fwd.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

function checkAndRecordIpLimit(ip: string, nowMs: number): boolean {
  if (!ip || ip === "unknown") return true;
  const recent = (ipSubmissionTimestamps.get(ip) || []).filter(
    (ts) => nowMs - ts < IP_WINDOW_MS
  );
  if (recent.length >= MAX_SUBMISSIONS_PER_IP_HOUR) {
    ipSubmissionTimestamps.set(ip, recent);
    return false;
  }
  recent.push(nowMs);
  ipSubmissionTimestamps.set(ip, recent);
  return true;
}

function normalizeWebsiteAndKey(raw?: string | null): {
  valid: boolean;
  normalizedUrl: string | null;
  siteKey: string | null;
} {
  const trimmed = raw?.trim();
  if (!trimmed) {
    return { valid: true, normalizedUrl: null, siteKey: null };
  }
  const withScheme = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  const parsed = isSafePublicUrl(withScheme);
  if (!parsed) {
    return { valid: false, normalizedUrl: null, siteKey: null };
  }
  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  if (MULTI_TENANT_HOSTS.has(host)) {
    const segs = parsed.pathname
      .split("/")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
      .slice(0, 2);
    return {
      valid: true,
      normalizedUrl: parsed.toString(),
      siteKey: segs.length > 0 ? `${host}/${segs.join("/")}` : host,
    };
  }
  return {
    valid: true,
    normalizedUrl: parsed.toString(),
    siteKey: host,
  };
}

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const parsed = SubmitSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            "Please fill in the maker's name, handle, and a brief story pitch (at least 10 characters).",
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const isZh = d.locale === "zh";

    // 1. Silent honeypot drop for automated directory bots
    if (d.companyFax && d.companyFax.trim().length > 0) {
      return NextResponse.json({
        ok: true,
        storedIn: "honeypot",
        adminNotified: false,
      });
    }

    // 2. Validate public website URL & compute root-domain deduplication key
    const siteCheck = normalizeWebsiteAndKey(d.website);
    if (!siteCheck.valid) {
      return NextResponse.json(
        {
          error: isZh
            ? "请输入有效的公开产品网址（https://...）。"
            : "Please enter a valid public website URL (https://...).",
        },
        { status: 400 }
      );
    }

    // 3. Per-IP hourly rate limit
    const nowMs = Date.now();
    const clientIp = getClientIp(request);
    if (!checkAndRecordIpLimit(clientIp, nowMs)) {
      return NextResponse.json(
        {
          error: isZh
            ? "提交过于频繁，请稍后再试；如果你想立即展示产品，可直接登录认领个人 Maker CV。"
            : "Too many submissions from this network. Please try again later, or sign in to claim your Maker CV directly.",
        },
        { status: 429 }
      );
    }

    const cleanUsername =
      slugifyUsername(d.username) || slugifyUsername(d.makerName);
    const cleanSubmittedBy = d.submittedBy?.trim() || null;

    // 4. Database-backed root-domain deduplication & contact burst protection
    const adminDb = getServiceSupabase();
    let recentHourCount = 0;

    if (adminDb) {
      const { data: recentRows } = await adminDb
        .from("submissions")
        .select("username, website, submitted_by, status, created_at")
        .neq("username", "newsletter")
        .order("created_at", { ascending: false })
        .limit(120);

      if (recentRows && recentRows.length > 0) {
        let sameContact24h = 0;

        for (const row of recentRows) {
          const rowTime = new Date(row.created_at).getTime();
          const ageMs = Number.isFinite(rowTime) ? nowMs - rowTime : Infinity;

          if (ageMs < IP_WINDOW_MS) {
            recentHourCount += 1;
          }

          if (
            cleanSubmittedBy &&
            row.submitted_by &&
            ageMs < 24 * 60 * 60 * 1000 &&
            row.submitted_by.trim().toLowerCase() ===
              cleanSubmittedBy.toLowerCase()
          ) {
            sameContact24h += 1;
          }

          const rowSiteKey = normalizeWebsiteAndKey(row.website).siteKey;
          const sameDomain =
            Boolean(siteCheck.siteKey) && rowSiteKey === siteCheck.siteKey;
          const sameHandlePending =
            row.status === "pending" && row.username === cleanUsername;

          if (
            sameHandlePending ||
            (sameDomain &&
              (row.status === "pending" || ageMs < DOMAIN_COOLDOWN_MS))
          ) {
            return NextResponse.json(
              {
                error: isZh
                  ? "该产品域名或短链近期已提交过（同一域名无需拆分多个子页面重复投稿）。如需立即上线主页，请直接去工作台免费认领 Maker CV。"
                  : "This domain or handle was already submitted recently (please do not submit multiple sub-pages of the same domain). To go live immediately, claim your Maker CV in Maker Studio.",
              },
              { status: 409 }
            );
          }
        }

        if (sameContact24h >= MAX_SUBMISSIONS_PER_CONTACT_24H) {
          return NextResponse.json(
            {
              error: isZh
                ? "同一联系方式 24 小时内最多提交 2 个项目。如需直接创建主页，请登录创作者工作台。"
                : "Up to 2 submissions per 24 hours per contact. Sign in to Maker Studio to publish your portfolio directly.",
            },
            { status: 429 }
          );
        }
      }
    }

    const record = {
      id: `sub-${nowMs}`,
      maker_name: d.makerName.trim(),
      username: cleanUsername,
      website: siteCheck.normalizedUrl,
      x_handle: d.xHandle?.trim().replace(/^@/, "") || null,
      github_handle: d.githubHandle?.trim().replace(/^@/, "") || null,
      mrr_estimate: d.mrrEstimate?.trim() || null,
      story_pitch: d.storyPitch.trim(),
      submitted_by: cleanSubmittedBy,
      status: "pending",
      created_at: new Date(nowMs).toISOString(),
    };

    let storedIn: "supabase" | "local" = "local";

    const supabase = await createServerSupabase();
    let verifiedUserEmail: string | null = null;

    if (supabase) {
      const { data: authData } = await supabase.auth
        .getUser()
        .catch(() => ({ data: { user: null } }));
      verifiedUserEmail = authData?.user?.email?.toLowerCase() ?? null;

      const { error } = await supabase.from("submissions").insert({
        maker_name: record.maker_name,
        username: record.username,
        website: record.website,
        x_handle: record.x_handle,
        github_handle: record.github_handle,
        mrr_estimate: record.mrr_estimate,
        story_pitch: record.story_pitch,
        submitted_by: record.submitted_by,
      });
      if (!error) {
        storedIn = "supabase";
      }
    }

    // Also persist locally when filesystem is writable (dev / self-hosted)
    try {
      const dataDir = path.join(process.cwd(), "data");
      const filePath = path.join(dataDir, "community-submissions.json");
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      const existing = fs.existsSync(filePath)
        ? JSON.parse(fs.readFileSync(filePath, "utf8"))
        : [];
      const list = Array.isArray(existing) ? existing : [];
      list.unshift(record);
      fs.writeFileSync(filePath, JSON.stringify(list.slice(0, 200), null, 2));
    } catch {
      // Read-only filesystem in serverless environments; ignore if already saved to Supabase
    }

    // Cap admin alert emails per hour so automated bursts cannot exhaust Resend quota
    const adminAlert =
      recentHourCount < ADMIN_EMAIL_HOURLY_CAP
        ? await sendSubmissionAlertEmail({
            adminEmails: getAdminEmails(),
            makerName: record.maker_name,
            username: record.username,
            website: record.website,
            mrrEstimate: record.mrr_estimate,
            storyPitch: record.story_pitch,
            submittedBy: record.submitted_by,
          }).catch(() => ({ sent: false }))
        : { sent: false };

    // Never send external receipt emails to unverified anonymous addresses (prevents backscatter / domain reputation abuse)
    if (
      record.submitted_by &&
      verifiedUserEmail &&
      record.submitted_by.toLowerCase() === verifiedUserEmail
    ) {
      await sendSubmissionReceiptEmail({
        email: verifiedUserEmail,
        makerName: record.maker_name,
        username: record.username,
      }).catch(() => {});
    }

    return NextResponse.json({
      ok: true,
      storedIn,
      adminNotified: adminAlert.sent,
      submission: record,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to process submission right now." },
      { status: 500 }
    );
  }
}
