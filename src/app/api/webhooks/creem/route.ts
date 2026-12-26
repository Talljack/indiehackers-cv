import crypto from "crypto";
import { NextResponse } from "next/server";
import {
  fulfillPaidOrder,
  getServiceSupabase,
  SKU_CATALOG,
  type CheckoutSku,
} from "@/lib/billing";

export const runtime = "nodejs";

function verifyCreemSignature(
  payload: string,
  signature: string,
  secret: string
): boolean {
  const expected = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex");
  const cleanSig = signature.trim().toLowerCase();
  if (cleanSig.length !== expected.length) return false;
  return crypto.timingSafeEqual(
    Buffer.from(cleanSig, "utf8"),
    Buffer.from(expected, "utf8")
  );
}

export async function POST(request: Request) {
  const webhookSecret = process.env.CREEM_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json(
      { error: "CREEM_WEBHOOK_SECRET is not configured." },
      { status: 503 }
    );
  }

  const signature = request.headers.get("creem-signature") || "";
  const rawBody = await request.text();

  if (!signature || !verifyCreemSignature(rawBody, signature, webhookSecret)) {
    return NextResponse.json(
      { error: "Invalid creem-signature." },
      { status: 400 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const eventType = String(body.eventType || body.type || "");
  const obj = (body.object || body.data || {}) as Record<string, unknown>;
  const meta = ((obj.metadata as Record<string, string>) ||
    (body.metadata as Record<string, string>) ||
    {}) as Record<string, string>;

  if (
    eventType === "checkout.completed" ||
    eventType === "subscription.paid" ||
    eventType === "subscription.active"
  ) {
    const rawSku = (meta.sku || meta.plan || "") as CheckoutSku;
    if (rawSku && rawSku in SKU_CATALOG) {
      const customer = (obj.customer || {}) as Record<string, unknown>;
      const order = (obj.order || {}) as Record<string, unknown>;
      // Key by unique order/event ID first so recurring monthly/yearly renewals aren't skipped as duplicates of the subscription ID
      const uniqueSessionId = String(
        order.id || body.id || obj.id || `creem_${Date.now()}`
      );
      await fulfillPaidOrder({
        provider: "creem",
        providerSessionId: uniqueSessionId,
        sku: rawSku,
        amountCents:
          typeof order.amount === "number"
            ? order.amount
            : SKU_CATALOG[rawSku].amountCents,
        email:
          typeof customer.email === "string"
            ? customer.email
            : meta.email || null,
        customerId: typeof customer.id === "string" ? customer.id : null,
        userId: meta.userId || null,
        username: meta.username || null,
      });
    }
  } else if (
    eventType === "subscription.canceled" ||
    eventType === "subscription.expired"
  ) {
    const admin = getServiceSupabase();
    const customer = (obj.customer || {}) as Record<string, unknown>;
    const customerId = typeof customer.id === "string" ? customer.id : null;
    if (admin && (meta.userId || customerId)) {
      const q = admin
        .from("profiles")
        .update({ plan: "free", pro_expires_at: null })
        .neq("plan", "lifetime");
      if (meta.userId) {
        await q.eq("user_id", meta.userId);
      } else if (customerId) {
        await q.eq("payment_customer_id", customerId);
      }
    }
  }

  return NextResponse.json({ received: true, eventType });
}
