import { createClient as createSupabaseAdmin } from "@supabase/supabase-js";
import { sendPaymentReceiptEmail } from "@/lib/email";
import { slugifyUsername } from "@/lib/utils";

export type CheckoutSku = "monthly" | "yearly" | "lifetime";

export interface SkuDefinition {
  sku: CheckoutSku;
  name: string;
  nameZh: string;
  description: string;
  amountCents: number;
  mode: "subscription" | "payment";
  interval?: "month" | "year";
  stripePriceEnv: string;
  creemProductEnv: string;
  successRedirect: string;
}

export const SKU_CATALOG: Record<CheckoutSku, SkuDefinition> = {
  monthly: {
    sku: "monthly",
    name: "indiehackers.cv Pro (Monthly)",
    nameZh: "Pro 独立开发者月付版",
    description:
      "Unlimited Indie Agent, 5s Landing Page Audits & 6-platform launch copy, all deep founder playbooks, custom domain, and white-label CV.",
    amountCents: 500,
    mode: "subscription",
    interval: "month",
    stripePriceEnv: "STRIPE_PRICE_MONTHLY",
    creemProductEnv: "CREEM_PRODUCT_MONTHLY",
    successRedirect: "/dashboard?upgraded=monthly",
  },
  yearly: {
    sku: "yearly",
    name: "indiehackers.cv Pro (Yearly)",
    nameZh: "Pro 独立开发者年付版",
    description:
      "Full Pro access for 12 months — save 52%. Includes unlimited Indie Agent, 5s Landing Page Audits, deep playbooks, custom domain, and zero watermark.",
    amountCents: 2900,
    mode: "subscription",
    interval: "year",
    stripePriceEnv: "STRIPE_PRICE_YEARLY",
    creemProductEnv: "CREEM_PRODUCT_YEARLY",
    successRedirect: "/dashboard?upgraded=yearly",
  },
  lifetime: {
    sku: "lifetime",
    name: "indiehackers.cv Early Bird Lifetime",
    nameZh: "早鸟终身买断版（前 100 名）",
    description:
      "Pay once ($39 Early Bird), keep all Pro features & unlimited Indie Agent forever + Gold Early Maker badge.",
    amountCents: 3900,
    mode: "payment",
    stripePriceEnv: "STRIPE_PRICE_LIFETIME",
    creemProductEnv: "CREEM_PRODUCT_LIFETIME",
    successRedirect: "/dashboard?upgraded=lifetime",
  },
};

export function getServiceSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createSupabaseAdmin(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function createCreemCheckoutSession(params: {
  skuDef: SkuDefinition;
  productId: string;
  successUrl: string;
  email?: string;
  metadata: Record<string, string>;
}): Promise<{ checkoutUrl: string; sessionId: string } | null> {
  const apiKey = process.env.CREEM_API_KEY;
  if (!apiKey || !params.productId) return null;

  const isTest = apiKey.startsWith("creem_test_");
  const baseUrl = isTest
    ? "https://test-api.creem.io/v1"
    : "https://api.creem.io/v1";

  const res = await fetch(`${baseUrl}/checkouts`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
    },
    body: JSON.stringify({
      product_id: params.productId,
      success_url: params.successUrl,
      customer: params.email ? { email: params.email } : undefined,
      metadata: params.metadata,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Creem checkout error (${res.status}): ${errText.slice(0, 180)}`);
  }

  const data = (await res.json()) as {
    id?: string;
    checkout_url?: string;
  };
  if (!data.checkout_url) {
    throw new Error("Creem API did not return checkout_url.");
  }

  return {
    checkoutUrl: data.checkout_url,
    sessionId: data.id || `creem_${Date.now()}`,
  };
}

export async function fulfillPaidOrder(params: {
  provider: "stripe" | "creem";
  providerSessionId: string;
  sku: CheckoutSku;
  amountCents?: number;
  email?: string | null;
  customerId?: string | null;
  userId?: string | null;
  username?: string | null;
}) {
  const admin = getServiceSupabase();
  if (!admin) {
    return { fulfilled: false, reason: "missing_service_role" };
  }

  const now = new Date();
  const skuDef = SKU_CATALOG[params.sku];

  // Idempotency guard: skip duplicate webhook deliveries if already paid
  const { data: existingOrder } = await admin
    .from("orders")
    .select("status")
    .eq("provider_session_id", params.providerSessionId)
    .maybeSingle();
  if (existingOrder?.status === "paid") {
    return { fulfilled: true, duplicate: true };
  }

  // 1. Upsert order record as paid
  await admin.from("orders").upsert(
    {
      provider: params.provider,
      provider_session_id: params.providerSessionId,
      user_id: params.userId || null,
      email: params.email || null,
      profile_username: params.username || null,
      sku: params.sku,
      amount_cents: params.amountCents ?? skuDef.amountCents,
      currency: "usd",
      status: "paid",
      paid_at: now.toISOString(),
      metadata: {},
    },
    { onConflict: "provider_session_id" }
  );

  // 2. Fulfill plan upgrades (never downgrade an existing lifetime account; auto-provision profile if brand-new user paid before first Studio save)
  const planValue = params.sku === "lifetime" ? "lifetime" : "pro";
  const expiresAt =
    params.sku === "lifetime"
      ? null
      : new Date(
          now.getTime() +
            (params.sku === "yearly" ? 366 : 32) * 24 * 60 * 60 * 1000
        ).toISOString();

  if (params.userId) {
    const { data: existingProf } = await admin
      .from("profiles")
      .select("id, plan")
      .eq("user_id", params.userId)
      .maybeSingle();

    if (existingProf) {
      if (existingProf.plan === "lifetime" && planValue !== "lifetime") {
        // Never overwrite lifetime with a recurring expiry
        await admin
          .from("profiles")
          .update({
            payment_provider: params.provider,
            payment_customer_id: params.customerId || null,
          })
          .eq("user_id", params.userId);
      } else {
        await admin
          .from("profiles")
          .update({
            plan: planValue,
            pro_expires_at: expiresAt,
            payment_provider: params.provider,
            payment_customer_id: params.customerId || null,
          })
          .eq("user_id", params.userId);
      }
    } else {
      // Brand-new signed-in user purchased before saving a Studio profile: bootstrap their profile row so plan is immediately active!
      const emailPrefix = params.email ? params.email.split("@")[0] : "";
      const baseSlug =
        slugifyUsername(params.username || emailPrefix || "maker") || "maker";
      const fallbackHandle = `${baseSlug.slice(0, 22)}-${params.userId.replace(/-/g, "").slice(0, 5)}`;
      const { data: collision } = await admin
        .from("profiles")
        .select("id")
        .eq("username", baseSlug)
        .maybeSingle();
      const chosenHandle =
        baseSlug.length >= 2 && !collision ? baseSlug : fallbackHandle;

      await admin.from("profiles").insert({
        user_id: params.userId,
        username: chosenHandle,
        name: chosenHandle.charAt(0).toUpperCase() + chosenHandle.slice(1),
        plan: planValue,
        pro_expires_at: expiresAt,
        payment_provider: params.provider,
        payment_customer_id: params.customerId || null,
      });
    }
  } else if (params.username) {
    await admin
      .from("profiles")
      .update({
        plan: planValue,
        pro_expires_at: expiresAt,
        payment_provider: params.provider,
        payment_customer_id: params.customerId || null,
      })
      .eq("username", params.username.toLowerCase())
      .neq("plan", "lifetime");
  }

  // 3. Send Resend payment confirmation & Pro welcome email
  const usd = ((params.amountCents ?? skuDef.amountCents) / 100).toFixed(0);
  if (params.email) {
    await sendPaymentReceiptEmail({
      email: params.email,
      skuName: skuDef.name,
      amountUsd: usd,
      dashboardUrl: `https://indiehackers.cv${skuDef.successRedirect}`,
    }).catch(() => {});
  }

  // 4. Optional Telegram revenue notification to founder
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const ownerChatId = process.env.OWNER_TELEGRAM_CHAT_ID;
  if (botToken && ownerChatId) {
    const msg = [
      `💰 New Payment on indiehackers.cv!`,
      `SKU: ${skuDef.name} ($${usd})`,
      `Provider: ${params.provider}`,
      params.email ? `Buyer: ${params.email}` : "",
      params.username ? `Profile: https://indiehackers.cv/${params.username}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: ownerChatId, text: msg }),
    }).catch(() => {});
  }

  return { fulfilled: true };
}
