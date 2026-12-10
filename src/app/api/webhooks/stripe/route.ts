import { NextResponse } from "next/server";
import Stripe from "stripe";
import { fulfillPaidOrder, SKU_CATALOG, type CheckoutSku } from "@/lib/billing";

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

  if (event.type === "checkout.session.completed") {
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
  }

  return NextResponse.json({ received: true, type: event.type });
}
