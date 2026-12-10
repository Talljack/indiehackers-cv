import { NextResponse } from "next/server";
import { getActiveSponsorSlots } from "@/lib/profiles";
import { getServiceSupabase } from "@/lib/billing";

const MAX_WEEKLY_SLOTS = 4;

export async function GET() {
  const slots = await getActiveSponsorSlots();
  return NextResponse.json({
    slots,
    activeCount: slots.length,
    maxSlots: MAX_WEEKLY_SLOTS,
    availableSlots: Math.max(0, MAX_WEEKLY_SLOTS - slots.length),
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { slotId?: string };
    if (!body.slotId) {
      return NextResponse.json({ error: "Missing slotId." }, { status: 400 });
    }
    const admin = getServiceSupabase();
    if (admin) {
      const { data } = await admin
        .from("sponsor_slots")
        .select("clicks")
        .eq("id", body.slotId)
        .maybeSingle();
      if (data) {
        await admin
          .from("sponsor_slots")
          .update({ clicks: Number(data.clicks || 0) + 1 })
          .eq("id", body.slotId);
      }
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
