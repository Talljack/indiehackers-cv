import { NextResponse } from "next/server";
import { getMergedLaunchDirectories } from "@/lib/directory-curator";

export async function GET() {
  const data = await getMergedLaunchDirectories();
  return NextResponse.json(
    { ok: true, ...data },
    {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    }
  );
}
