import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { LAUNCH_DIRECTORIES } from "@/data/launch-directories";
import { readPrivateJson, writePrivateJson } from "@/lib/app-store";
import { createServerSupabase } from "@/lib/supabase/server";

const STATS_PATH = "launch/directory-stats.json";
const VALID_DIRECTORY_IDS = new Set(LAUNCH_DIRECTORIES.map((d) => d.id));

export interface DirectoryStatEntry {
  approvedCount: number;
  brokenCount: number;
  totalDays: number;
  avgDays: number | null;
  voters?: string[];
  updatedAt: string;
}

type StoredDirectoryStats = Record<string, DirectoryStatEntry>;

const reportSchema = z.object({
  directoryId: z.string().trim().min(1).max(80),
  outcome: z.enum(["fast", "medium", "slow", "broken"]),
});

const OUTCOME_DAYS: Record<"fast" | "medium" | "slow", number> = {
  fast: 2,
  medium: 5,
  slow: 14,
};

export async function GET() {
  const stats = await readPrivateJson<StoredDirectoryStats>(STATS_PATH, {});
  const sanitized = Object.fromEntries(
    Object.entries(stats).map(([k, v]) => [
      k,
      {
        approvedCount: v.approvedCount,
        brokenCount: v.brokenCount,
        avgDays: v.avgDays,
        updatedAt: v.updatedAt,
      },
    ])
  );
  return NextResponse.json({ ok: true, stats: sanitized });
}

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabase();
  const { data: auth } = (await supabase?.auth.getUser()) ?? { data: null };
  if (!auth?.user) {
    return NextResponse.json(
      { error: "Please sign in to submit directory feedback." },
      { status: 401 }
    );
  }

  const parsed = reportSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid report payload." }, { status: 400 });
  }

  const { directoryId, outcome } = parsed.data;
  if (!VALID_DIRECTORY_IDS.has(directoryId)) {
    return NextResponse.json({ error: "Unknown directoryId." }, { status: 400 });
  }

  const stats = await readPrivateJson<StoredDirectoryStats>(STATS_PATH, {});
  const prev = stats[directoryId] ?? {
    approvedCount: 0,
    brokenCount: 0,
    totalDays: 0,
    avgDays: null,
    voters: [],
    updatedAt: new Date().toISOString(),
  };

  const voters = Array.isArray(prev.voters) ? prev.voters : [];
  if (voters.includes(auth.user.id)) {
    return NextResponse.json({
      ok: true,
      duplicate: true,
      directoryId,
      stat: {
        approvedCount: prev.approvedCount,
        brokenCount: prev.brokenCount,
        totalDays: prev.totalDays,
        avgDays: prev.avgDays,
        updatedAt: prev.updatedAt,
      },
    });
  }

  if (outcome === "broken") {
    prev.brokenCount += 1;
  } else {
    prev.approvedCount += 1;
    prev.totalDays += OUTCOME_DAYS[outcome];
    prev.avgDays = Math.round((prev.totalDays / prev.approvedCount) * 10) / 10;
  }
  prev.voters = [...voters, auth.user.id].slice(-200);
  prev.updatedAt = new Date().toISOString();
  stats[directoryId] = prev;

  await writePrivateJson(STATS_PATH, stats);
  return NextResponse.json({
    ok: true,
    directoryId,
    stat: {
      approvedCount: prev.approvedCount,
      brokenCount: prev.brokenCount,
      totalDays: prev.totalDays,
      avgDays: prev.avgDays,
      updatedAt: prev.updatedAt,
    },
  });
}
