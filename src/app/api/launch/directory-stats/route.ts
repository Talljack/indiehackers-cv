import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { readPrivateJson, writePrivateJson } from "@/lib/app-store";
import { createServerSupabase } from "@/lib/supabase/server";

const STATS_PATH = "launch/directory-stats.json";

export interface DirectoryStatEntry {
  approvedCount: number;
  brokenCount: number;
  totalDays: number;
  avgDays: number | null;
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
  return NextResponse.json({ ok: true, stats });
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
  const stats = await readPrivateJson<StoredDirectoryStats>(STATS_PATH, {});
  const prev = stats[directoryId] ?? {
    approvedCount: 0,
    brokenCount: 0,
    totalDays: 0,
    avgDays: null,
    updatedAt: new Date().toISOString(),
  };

  if (outcome === "broken") {
    prev.brokenCount += 1;
  } else {
    prev.approvedCount += 1;
    prev.totalDays += OUTCOME_DAYS[outcome];
    prev.avgDays = Math.round((prev.totalDays / prev.approvedCount) * 10) / 10;
  }
  prev.updatedAt = new Date().toISOString();
  stats[directoryId] = prev;

  await writePrivateJson(STATS_PATH, stats);
  return NextResponse.json({ ok: true, directoryId, stat: prev });
}
