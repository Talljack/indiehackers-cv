import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/admin";

export async function GET() {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ isAdmin: false, email: null });
  }
  const { data } = await supabase.auth.getUser();
  const email = data.user?.email ?? null;
  return NextResponse.json({
    isAdmin: isAdminEmail(email),
    email,
  });
}
