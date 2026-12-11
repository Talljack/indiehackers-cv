import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createServerSupabase } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    return NextResponse.json(
      { error: "Stripe is not configured yet." },
      { status: 503 }
    );
  }

  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase auth not configured." },
      { status: 503 }
    );
  }

  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    return NextResponse.json(
      { error: "Please sign in to manage your billing." },
      { status: 401 }
    );
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("payment_customer_id")
    .eq("user_id", auth.user.id)
    .maybeSingle();

  const stripe = new Stripe(secretKey);
  let customerId = profile?.payment_customer_id as string | null;

  // Fallback lookup by email if customer_id wasn't saved yet
  if (!customerId && auth.user.email) {
    const existing = await stripe.customers.list({
      email: auth.user.email,
      limit: 1,
    });
    customerId = existing.data[0]?.id || null;
  }

  if (!customerId) {
    return NextResponse.json(
      {
        error:
          "No active Stripe billing profile found for your account yet. Upgrade to Pro first.",
      },
      { status: 404 }
    );
  }

  const origin = (
    process.env.NEXT_PUBLIC_SITE_URL ||
    request.headers.get("origin") ||
    "https://indiehackers.cv"
  ).replace(/\/$/, "");

  const portal = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: `${origin}/dashboard`,
  });

  return NextResponse.json({ url: portal.url });
}
