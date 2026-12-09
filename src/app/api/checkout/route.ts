import { NextResponse } from "next/server";
import Stripe from "stripe";
import { z } from "zod";

const CheckoutSchema = z.object({
  plan: z.enum(["monthly", "yearly", "lifetime"]),
  username: z.string().max(64).optional(),
});

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const parsed = CheckoutSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid plan selection." },
        { status: 400 }
      );
    }

    const { plan, username } = parsed.data;
    const secretKey = process.env.STRIPE_SECRET_KEY;
    const priceMap: Record<typeof plan, string | undefined> = {
      monthly: process.env.STRIPE_PRICE_MONTHLY,
      yearly: process.env.STRIPE_PRICE_YEARLY,
      lifetime: process.env.STRIPE_PRICE_LIFETIME,
    };
    const priceId = priceMap[plan];

    if (!secretKey || !priceId) {
      return NextResponse.json({
        demo: true,
        plan,
        checkoutUrl: null,
        message:
          "Stripe Checkout is ready — set STRIPE_SECRET_KEY and STRIPE_PRICE_* in .env.local (or Vercel Env) to accept live payments.",
      });
    }

    const origin =
      process.env.NEXT_PUBLIC_SITE_URL ||
      request.headers.get("origin") ||
      "http://localhost:3000";

    const stripe = new Stripe(secretKey);
    const session = await stripe.checkout.sessions.create({
      mode: plan === "lifetime" ? "payment" : "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      allow_promotion_codes: true,
      metadata: {
        plan,
        username: username || "",
      },
      success_url: `${origin}/dashboard?upgraded=${plan}`,
      cancel_url: `${origin}/pricing?canceled=1`,
    });

    return NextResponse.json({
      demo: false,
      plan,
      checkoutUrl: session.url,
    });
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Failed to initialize checkout.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
