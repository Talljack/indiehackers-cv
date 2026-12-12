import { createHash } from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getShipFeed, giveShipPostKudos } from "@/lib/ship-feed";

const KudosSchema = z.object({
  action: z.literal("kudos"),
  postId: z.string().min(1).max(80),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const username = searchParams.get("username")?.trim() || undefined;
  const result = await getShipFeed(username);
  return NextResponse.json(result);
}

export async function POST(request: Request) {
  try {
    const parsed = KudosSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "anon";
    const voterKey = createHash("sha256")
      .update(`${ip}:${parsed.data.postId}`)
      .digest("hex")
      .slice(0, 16);

    const res = await giveShipPostKudos(parsed.data.postId, voterKey);
    if (!res) {
      return NextResponse.json({ error: "Post not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, ...res });
  } catch {
    return NextResponse.json(
      { error: "Unable to record kudos." },
      { status: 500 }
    );
  }
}
