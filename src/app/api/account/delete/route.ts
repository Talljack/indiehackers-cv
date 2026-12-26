import { NextResponse } from "next/server";
import Stripe from "stripe";
import { z } from "zod";
import {
  deleteEncryptedStripeKey,
  deletePrivateJson,
  deleteVerifiedProfileMeta,
  setUsernamePrivateFlag,
} from "@/lib/app-store";
import { getServiceSupabase } from "@/lib/billing";
import { createServerSupabase } from "@/lib/supabase/server";

const DeleteSchema = z.object({ confirm: z.string().min(1).max(120) });

/**
 * Permanently delete the signed-in account and its public CV.
 * The user must type their handle (or email if no CV yet) to confirm.
 */
export async function POST(request: Request) {
  const supabase = await createServerSupabase();
  const { data: auth } = (await supabase?.auth.getUser()) ?? { data: null };
  const user = auth?.user;
  if (!user) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  const parsed = DeleteSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Confirmation is required." }, { status: 400 });
  }

  const admin = getServiceSupabase();
  if (!admin) {
    return NextResponse.json({ error: "Database is not configured." }, { status: 500 });
  }

  const { data: profile } = await admin
    .from("profiles")
    .select("id, username, payment_provider, payment_customer_id")
    .eq("user_id", user.id)
    .maybeSingle();

  const expected = (profile?.username || user.email || "").toLowerCase();
  if (!expected || parsed.data.confirm.trim().toLowerCase() !== expected) {
    return NextResponse.json(
      { error: "Confirmation text does not match." },
      { status: 400 }
    );
  }

  const username = profile?.username as string | undefined;

  // Cancel any active Stripe subscriptions so deleted users are never billed again
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (
    stripeKey &&
    profile?.payment_provider === "stripe" &&
    profile?.payment_customer_id
  ) {
    try {
      const stripe = new Stripe(stripeKey);
      const subs = await stripe.subscriptions.list({
        customer: String(profile.payment_customer_id),
        status: "all",
        limit: 20,
      });
      for (const sub of subs.data) {
        if (
          sub.status === "active" ||
          sub.status === "trialing" ||
          sub.status === "past_due"
        ) {
          await stripe.subscriptions.cancel(sub.id);
        }
      }
    } catch {
      // Do not block account deletion on Stripe network hiccups
    }
  }

  // Personal data keyed by handle / userId / email (not covered by FK cascades)
  await Promise.all([
    deleteEncryptedStripeKey(user.id).catch(() => false),
    deletePrivateJson(`user-data/bookmarks/${user.id}.json`).catch(() => false),
    ...(username
      ? [
          deleteVerifiedProfileMeta(username).catch(() => false),
          setUsernamePrivateFlag(username, false).catch(() => false),
          admin
            .from("inquiries")
            .delete()
            .eq("profile_username", username.toLowerCase()),
          admin
            .from("profile_events")
            .delete()
            .eq("profile_username", username.toLowerCase()),
        ]
      : []),
  ]);
  if (user.email) {
    await admin.from("newsletter_subscribers").delete().eq("email", user.email);
  }

  // Avatars in storage
  const { data: files } = await admin.storage.from("avatars").list(user.id);
  if (files && files.length > 0) {
    await admin.storage
      .from("avatars")
      .remove(files.map((f) => `${user.id}/${f.name}`));
  }

  // Profile (products cascade via FK), then the auth user itself
  if (profile?.id) {
    const { error: profileErr } = await admin
      .from("profiles")
      .delete()
      .eq("id", profile.id);
    if (profileErr) {
      return NextResponse.json({ error: profileErr.message }, { status: 500 });
    }
  }

  const { error: authErr } = await admin.auth.admin.deleteUser(user.id);
  if (authErr) {
    return NextResponse.json({ error: authErr.message }, { status: 500 });
  }

  await supabase?.auth.signOut().catch(() => {});
  return NextResponse.json({ ok: true });
}
