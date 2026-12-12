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
  plan: z.enum([
    "monthly",
    "yearly",
    "lifetime",
    "sponsor_week",
    "sponsor_month",
    "sale_boost",
    "launch_kit",
    "dfy_submit",
  ]),
  provider: z.enum(["auto", "creem", "stripe"]).optional(),
  username: z.string().max(64).optional(),
  email: z.string().email().max(160).optional(),
  productId: z.string().max(120).optional(),
  productName: z.string().max(120).optional(),
  productUrl: z.string().max(300).optional(),
  sponsor: z
    .object({
      productName: z.string().min(1).max(80),
      tagline: z.string().min(4).max(160),
      url: z.string().url().max(300),
      icon: z.string().max(8).optional(),
      badgeText: z.string().max(24).optional(),
      contactEmail: z.string().email().max(160),
    })
    .optional(),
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
      productId,
      productName,
      productUrl,
      sponsor,
    } = parsed.data;

    const sku: CheckoutSku = plan;
    const skuDef = SKU_CATALOG[sku];

    // Identify logged-in user if available
    let userId: string | null = null;
    let userEmail: string | undefined = inputEmail || sponsor?.contactEmail;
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
      // allow guest checkout for sponsor slots / dfy_submit
    }

    // Require sign-in for account-bound plans so fulfillment never loses userId
    if (
      sku === "monthly" ||
      sku === "yearly" ||
      sku === "lifetime" ||
      sku === "sale_boost"
    ) {
      if (!userId) {
        return NextResponse.json(
          {
            error: "Please sign in first before upgrading your account.",
            code: "AUTH_REQUIRED",
          },
          { status: 401 }
        );
      }
    }

    // Verify productId ownership for sale_boost
    if (sku === "sale_boost") {
      if (!productId) {
        return NextResponse.json(
          { error: "Please select a specific product in Maker Studio to boost." },
          { status: 400 }
        );
      }
      const adminCheck = getServiceSupabase();
      if (adminCheck && userId) {
        const { data: prodRow } = await adminCheck
          .from("products")
          .select("id, profiles!inner(user_id)")
          .eq("id", productId)
          .eq("profiles.user_id", userId)
          .maybeSingle();
        if (!prodRow) {
          return NextResponse.json(
            { error: "You can only boost products that belong to your own profile." },
            { status: 403 }
          );
        }
      }
    }

    const origin = (
      process.env.NEXT_PUBLIC_SITE_URL ||
      request.headers.get("origin") ||
      "https://indiehackers.cv"
    ).replace(/\/$/, "");
    const successUrl = `${origin}${skuDef.successRedirect}`;
    const cancelUrl =
      sku === "sponsor_week" || sku === "sponsor_month"
        ? `${origin}/sponsor?canceled=1`
        : sku === "launch_kit" || sku === "dfy_submit"
          ? `${origin}/launch?canceled=1`
          : sku === "sale_boost"
            ? `${origin}/for-sale?canceled=1`
            : `${origin}/pricing?canceled=1`;

    // Draft pending sponsor slot if booking a sponsor slot
    let sponsorSlotId: string | null = null;
    if ((sku === "sponsor_week" || sku === "sponsor_month") && sponsor) {
      const admin = getServiceSupabase();
      const dbClient = admin || (await createServerSupabase());
      if (dbClient) {
        const days = sku === "sponsor_month" ? 30 : 7;
        const now = new Date();
        const endsAt = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
        const { data: slotRow } = await dbClient
          .from("sponsor_slots")
          .insert({
            user_id: userId,
            product_name: sponsor.productName.trim(),
            tagline: sponsor.tagline.trim(),
            url: sponsor.url.trim(),
            icon: (sponsor.icon || "🚀").trim(),
            badge_text: (sponsor.badgeText || "SPONSOR").trim().toUpperCase(),
            contact_email: sponsor.contactEmail.trim(),
            slot_type: sku === "sponsor_month" ? "monthly" : "weekly",
            starts_at: now.toISOString(),
            ends_at: endsAt.toISOString(),
            status: "pending_payment",
          })
          .select("id")
          .single();
        if (slotRow?.id) {
          sponsorSlotId = String(slotRow.id);
        }
      }
    }

    const metadata: Record<string, string> = {
      sku,
      userId: userId || "",
      username: username || "",
      email: userEmail || "",
      sponsorSlotId: sponsorSlotId || "",
      productId: productId || "",
      productName: productName || sponsor?.productName || "",
      productUrl: productUrl || sponsor?.url || "",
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

    // 1. Primary: Stripe Checkout (works out of the box with STRIPE_SECRET_KEY — uses Price ID if set, or dynamic price_data)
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

    // 3. Payment gateway env not configured yet — preserve draft & return clear setup guide
    return NextResponse.json({
      demo: true,
      plan: sku,
      amountUsd: skuDef.amountCents / 100,
      sponsorSlotId,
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
