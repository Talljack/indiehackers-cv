import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";

const UpsertSchema = z.object({
  productName: z.string().min(1).max(80),
  directoryId: z.string().min(1).max(80),
  status: z.enum(["todo", "submitted", "live", "skipped"]),
  liveUrl: z.string().max(300).optional(),
  notes: z.string().max(300).optional(),
});

export async function GET(request: Request) {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ synced: false, submissions: [] });
  }
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    return NextResponse.json({ synced: false, submissions: [] });
  }

  const { searchParams } = new URL(request.url);
  const productName = searchParams.get("product") || "My Product";

  const { data, error } = await supabase
    .from("launch_submissions")
    .select("directory_id, status, live_url, notes, updated_at")
    .eq("user_id", auth.user.id)
    .eq("product_name", productName);

  if (error) {
    return NextResponse.json({ synced: false, submissions: [] });
  }

  return NextResponse.json({ synced: true, submissions: data || [] });
}

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const parsed = UpsertSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
    }

    const supabase = await createServerSupabase();
    if (!supabase) {
      return NextResponse.json({ synced: false });
    }
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      return NextResponse.json({ synced: false });
    }

    const { productName, directoryId, status, liveUrl, notes } = parsed.data;
    const { error } = await supabase.from("launch_submissions").upsert(
      {
        user_id: auth.user.id,
        product_name: productName,
        directory_id: directoryId,
        status,
        live_url: liveUrl || null,
        notes: notes || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,product_name,directory_id" }
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ synced: true });
  } catch {
    return NextResponse.json({ error: "Failed to save status." }, { status: 500 });
  }
}
