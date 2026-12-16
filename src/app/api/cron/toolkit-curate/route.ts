import { NextResponse } from "next/server";
import { getNotifyEmails, isAdminEmail } from "@/lib/admin";
import { runDailyDirectoryCuration } from "@/lib/directory-curator";
import { sendToolkitCurateReportEmail } from "@/lib/email";
import { createServerSupabase } from "@/lib/supabase/server";
import { runDailyToolkitCuration } from "@/lib/toolkit-curator";

export const maxDuration = 60;

async function authorizeCronOrAdmin(request: Request): Promise<boolean> {
  const secret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get("authorization");
  if (secret && authHeader === `Bearer ${secret}`) {
    return true;
  }

  const supabase = await createServerSupabase();
  if (supabase) {
    const { data } = await supabase.auth.getUser();
    if (data.user && isAdminEmail(data.user.email)) {
      return true;
    }
  }

  return false;
}

export async function GET(request: Request) {
  if (!(await authorizeCronOrAdmin(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const maxAddParam = Number(
    new URL(request.url).searchParams.get("maxAdd") || "1"
  );
  const maxAdd = Number.isFinite(maxAddParam)
    ? Math.max(1, Math.min(3, Math.floor(maxAddParam)))
    : 1;

  const shouldNotify =
    new URL(request.url).searchParams.get("notify") !== "0";

  try {
    const [toolkit, directories] = await Promise.all([
      runDailyToolkitCuration(maxAdd),
      runDailyDirectoryCuration(1),
    ]);

    const hasUpdates =
      toolkit.added.length > 0 ||
      directories.added.length > 0 ||
      toolkit.pruned.length > 0 ||
      directories.pruned.length > 0;

    const emailRes =
      shouldNotify && hasUpdates
        ? await sendToolkitCurateReportEmail({
            adminEmails: getNotifyEmails(),
            addedTools: toolkit.added.map((t) => ({
              name: t.name,
              category: t.category,
              summaryZh: t.summary.zh || t.summary.en,
              url: t.url,
            })),
            addedDirectories: directories.added.map((d) => ({
              name: d.name,
              dr: d.dr,
              pricing: d.pricing,
              url: d.url,
            })),
            prunedTools: toolkit.pruned.map((p) => ({
              name: p.name,
              reason: p.reason,
            })),
            prunedDirectories: directories.pruned,
            totalCuratedTools: toolkit.totalCurated,
            totalCuratedDirectories: directories.totalCurated,
          }).catch(() => ({ sent: false }))
        : { sent: false };

    return NextResponse.json({
      ok: toolkit.ok || directories.ok,
      adminEmailed: emailRes.sent,
      toolkit,
      directories,
      ranAt: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Toolkit curation failed",
        ranAt: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  return GET(request);
}
