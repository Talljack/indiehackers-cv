import { NextRequest, NextResponse } from "next/server";
import {
  getToolkitClickMap,
  incrementToolkitClick,
} from "@/lib/toolkit-curator";

export async function GET() {
  const clicks = await getToolkitClickMap();
  return NextResponse.json(
    { ok: true, clicks },
    {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    }
  );
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { id?: string };
  const id = typeof body.id === "string" ? body.id.trim() : "";
  if (!id || !/^[a-zA-Z0-9._:-]{1,80}$/.test(id)) {
    return NextResponse.json({ error: "Invalid toolkit item id" }, { status: 400 });
  }

  const nextCount = await incrementToolkitClick(id);
  return NextResponse.json({ ok: true, id, clicks: nextCount });
}
