import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";

const TrackSchema = z.object({
  username: z.string().min(1).max(64),
  eventType: z.enum(["view", "product_click", "share_click"]),
  targetId: z.string().max(120).optional(),
  targetLabel: z.string().max(160).optional(),
  referrer: z.string().max(500).optional(),
});

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const parsed = TrackSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid analytics event payload." },
        { status: 400 }
      );
    }

    const { username, eventType, targetId, targetLabel, referrer } = parsed.data;
    const supabase = await createServerSupabase();

    if (!supabase) {
      return NextResponse.json({ ok: true, mode: "local" });
    }

    const { error } = await supabase.from("profile_events").insert({
      profile_username: username.toLowerCase(),
      event_type: eventType,
      target_id: targetId || null,
      target_label: targetLabel || null,
      referrer: referrer || null,
    });

    if (error) {
      return NextResponse.json(
        { ok: false, mode: "local", warning: error.message },
        { status: 200 }
      );
    }

    return NextResponse.json({ ok: true, mode: "supabase" });
  } catch {
    return NextResponse.json(
      { error: "Unable to record analytics event." },
      { status: 400 }
    );
  }
}
