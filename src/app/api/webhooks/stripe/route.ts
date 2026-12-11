import { NextResponse } from "next/server";
import Stripe from "stripe";
import {
  fulfillPaidOrder,
  getServiceSupabase,
  SKU_CATALOG,
  type CheckoutSku,
} from "@/lib/billing";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!secretKey || !webhookSecret) {
    return NextResponse.json(
      { error: "Stripe webhook environment variables are not configured." },
      { status: 503 }
    );
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json(
      { error: "Missing stripe-signature header." },
      { status: 400 }
    );
  }

  const rawBody = await request.text();
  const stripe = new Stripe(secretKey);

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Invalid signature";
    return NextResponse.json(
      { error: `Webhook signature verification failed: ${msg}` },
      { status: 400 }
    );
  }

  const admin = getServiceSupabase();

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const meta = session.metadata || {};
      const rawSku = (meta.sku || meta.plan || "") as CheckoutSku;
      if (rawSku && rawSku in SKU_CATALOG) {
        await fulfillPaidOrder({
          provider: "stripe",
          providerSessionId: session.id,
          sku: rawSku,
          amountCents: session.amount_total ?? SKU_CATALOG[rawSku].amountCents,
          email: session.customer_details?.email || meta.email || null,
          customerId:
            typeof session.customer === "string" ? session.customer : null,
          userId: meta.userId || null,
          username: meta.username || null,
          sponsorSlotId: meta.sponsorSlotId || null,
          productId: meta.productId || null,
          productName: meta.productName || null,
          productUrl: meta.productUrl || null,
        });
      }
      break;
    }

    case "invoice.payment_succeeded": {
      const invoice = event.data.object as Stripe.Invoice;
      const customerId =
        typeof invoice.customer === "string" ? invoice.customer : null;
      if (admin && customerId && invoice.billing_reason === "subscription_cycle") {
        const lineEnd = invoice.lines?.data?.[0]?.period?.end;
        const expiresAt = lineEnd
          ? new Date(lineEnd * 1000).toISOString()
          : new Date(Date.now() + 32 * 24 * 60 * 60 * 1000).toISOString();
        await admin
          .from("profiles")
          .update({
            plan: "pro",
            pro_expires_at: expiresAt,
            payment_provider: "stripe",
          })
          .eq("payment_customer_id", customerId)
          .neq("plan", "lifetime");
      }
      break;
    }

    case "customer.subscription.updated": {
      const sub = event.data.object as Stripe.Subscription;
      const customerId = typeof sub.customer === "string" ? sub.customer : null;
      if (admin && customerId) {
        const active = sub.status === "active" || sub.status === "trialing";
        const rawSub = sub as unknown as {
          current_period_end?: number;
          items?: { data?: { current_period_end?: number }[] };
        };
        const periodEnd =
          rawSub.current_period_end ??
          rawSub.items?.data?.[0]?.current_period_end;
        await admin
          .from("profiles")
          .update({
            plan: active ? "pro" : "free",
            pro_expires_at:
              active && periodEnd
                ? new Date(periodEnd * 1000).toISOString()
                : null,
          })
          .eq("payment_customer_id", customerId)
          .neq("plan", "lifetime");
      }
      break;
    }

    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      const customerId = typeof sub.customer === "string" ? sub.customer : null;
      if (admin && customerId) {
        await admin
          .from("profiles")
          .update({
            plan: "free",
            pro_expires_at: null,
          })
          .eq("payment_customer_id", customerId)
          .neq("plan", "lifetime");
      }
      break;
    }

    default:
      break;
  }

  return NextResponse.json({ received: true, type: event.type });
}
