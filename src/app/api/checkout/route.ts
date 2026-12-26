import { NextResponse } from "next/server";
import Stripe from "stripe";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";
import {
  createCreemCheckoutSession,
  getServiceSupabase,
  SKU_CATALOG,
  type CheckoutSku,
} from "@/lib/billing";

const CheckoutSchema = z.object({
  plan: z.enum(["monthly", "yearly", "lifetime"]),
  provider: z.enum(["auto", "creem", "stripe"]).optional(),
  username: z.string().max(64).optional(),
  email: z.string().email().max(160).optional(),
});

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const parsed = CheckoutSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid checkout request.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const {
      plan,
      provider = "auto",
      username,
      email: inputEmail,
    } = parsed.data;

    const sku: CheckoutSku = plan;
    const skuDef = SKU_CATALOG[sku];

    let userId: string | null = null;
    let userEmail: string | undefined = inputEmail;
    try {
      const supabase = await createServerSupabase();
      if (supabase) {
        const { data } = await supabase.auth.getUser();
        if (data.user) {
          userId = data.user.id;
          userEmail = userEmail || data.user.email || undefined;
        }
      }
    } catch {
      // handled below
    }

    if (!userId) {
      return NextResponse.json(
        {
          error: "Please sign in first before upgrading your account.",
          code: "AUTH_REQUIRED",
        },
        { status: 401 }
      );
    }

    const origin = (
      process.env.NEXT_PUBLIC_SITE_URL ||
      request.headers.get("origin") ||
      "https://indiehackers.cv"
    ).replace(/\/$/, "");
    const successUrl = `${origin}${skuDef.successRedirect}`;
    const cancelUrl = `${origin}/pricing?canceled=1`;

    const metadata: Record<string, string> = {
      sku,
      userId,
      username: username || "",
      email: userEmail || "",
    };

    const stripeKey = process.env.STRIPE_SECRET_KEY;
    const stripePriceId = process.env[skuDef.stripePriceEnv];
    const creemKey = process.env.CREEM_API_KEY;
    const creemProductId = process.env[skuDef.creemProductEnv];

    const preferStripe =
      provider === "stripe" || (provider === "auto" && Boolean(stripeKey));
    const preferCreem =
      provider === "creem" ||
      (provider === "auto" && !stripeKey && Boolean(creemKey && creemProductId));

    // 1. Primary: Stripe Checkout
    if (preferStripe && stripeKey) {
      const stripe = new Stripe(stripeKey);
      const lineItem: Stripe.Checkout.SessionCreateParams.LineItem = stripePriceId
        ? { price: stripePriceId, quantity: 1 }
        : {
            price_data: {
              currency: "usd",
              unit_amount: skuDef.amountCents,
              product_data: {
                name: skuDef.name,
                description: skuDef.description,
              },
              ...(skuDef.mode === "subscription" && skuDef.interval
                ? { recurring: { interval: skuDef.interval } }
                : {}),
            },
            quantity: 1,
          };

      const session = await stripe.checkout.sessions.create({
        mode: skuDef.mode,
        line_items: [lineItem],
        allow_promotion_codes: true,
        customer_email: userEmail,
        ...(skuDef.mode === "payment" ? { customer_creation: "always" } : {}),
        metadata,
        success_url: successUrl,
        cancel_url: cancelUrl,
      });

      const admin = getServiceSupabase();
      if (admin && session.id) {
        await admin.from("orders").upsert(
          {
            user_id: userId,
            email: userEmail || null,
            profile_username: username || null,
            provider: "stripe",
            provider_session_id: session.id,
            sku,
            amount_cents: skuDef.amountCents,
            status: "pending",
            metadata,
          },
          { onConflict: "provider_session_id" }
        );
      }

      return NextResponse.json({
        demo: false,
        provider: "stripe",
        plan: sku,
        checkoutUrl: session.url,
      });
    }

    // 2. Secondary: Creem.io Checkout
    if (preferCreem && creemKey && creemProductId) {
      const creemSession = await createCreemCheckoutSession({
        skuDef,
        productId: creemProductId,
        successUrl,
        email: userEmail,
        metadata,
      });

      if (creemSession) {
        const admin = getServiceSupabase();
        if (admin) {
          await admin.from("orders").upsert(
            {
              user_id: userId,
              email: userEmail || null,
              profile_username: username || null,
              provider: "creem",
              provider_session_id: creemSession.sessionId,
              sku,
              amount_cents: skuDef.amountCents,
              status: "pending",
              metadata,
            },
            { onConflict: "provider_session_id" }
          );
        }
        return NextResponse.json({
          demo: false,
          provider: "creem",
          plan: sku,
          checkoutUrl: creemSession.checkoutUrl,
        });
      }
    }

    return NextResponse.json({
      demo: true,
      plan: sku,
      amountUsd: skuDef.amountCents / 100,
      checkoutUrl: null,
      requiredEnv: {
        creem: ["CREEM_API_KEY", skuDef.creemProductEnv, "CREEM_WEBHOOK_SECRET"],
        stripe: ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET"],
      },
      message: `Checkout ready for ${skuDef.name} ($${skuDef.amountCents / 100}). Configure CREEM_API_KEY + ${skuDef.creemProductEnv} (or STRIPE_SECRET_KEY) in Vercel Env to activate live USD billing.`,
    });
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Failed to initialize checkout.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
