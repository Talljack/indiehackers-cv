import { createClient as createSupabaseAdmin } from "@supabase/supabase-js";
import { sendPaymentReceiptEmail } from "@/lib/email";

export type CheckoutSku =
  | "monthly"
  | "yearly"
  | "lifetime"
  | "sponsor_week"
  | "sponsor_month"
  | "sale_boost"
  | "launch_kit"
  | "dfy_submit";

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
      "Unlimited Indie Agent & AI launch copy, all deep founder playbooks, Friday Auto-Digest, custom domain, and white-label CV.",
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
      "Full Pro access for 12 months — save 35%. Includes unlimited Indie Agent, deep playbooks, Friday Auto-Digest, custom domain, and zero watermark.",
    amountCents: 3900,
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
  sponsor_week: {
    sku: "sponsor_week",
    name: "Featured Indie Sponsor Slot (7 Days)",
    nameZh: "首页黄金精选推广位（7 天早鸟价）",
    description:
      "7-day featured placement on indiehackers.cv homepage + permanent DoFollow SEO backlink.",
    amountCents: 1900,
    mode: "payment",
    stripePriceEnv: "STRIPE_PRICE_SPONSOR_WEEK",
    creemProductEnv: "CREEM_PRODUCT_SPONSOR_WEEK",
    successRedirect: "/sponsor?booked=weekly",
  },
  sponsor_month: {
    sku: "sponsor_month",
    name: "Featured Indie Sponsor Slot (30 Days)",
    nameZh: "首页黄金精选推广位（30 天早鸟价）",
    description:
      "30-day featured placement on indiehackers.cv homepage + permanent DoFollow SEO backlink.",
    amountCents: 5900,
    mode: "payment",
    stripePriceEnv: "STRIPE_PRICE_SPONSOR_MONTH",
    creemProductEnv: "CREEM_PRODUCT_SPONSOR_MONTH",
    successRedirect: "/sponsor?booked=monthly",
  },
  sale_boost: {
    sku: "sale_boost",
    name: "Micro-SaaS Verified Sale Boost (30 Days)",
    nameZh: "Micro-SaaS 待售尽调页置顶加速包",
    description:
      "Gold Featured Deal badge, top placement on /for-sale, and priority buyer routing for 30 days.",
    amountCents: 2900,
    mode: "payment",
    stripePriceEnv: "STRIPE_PRICE_SALE_BOOST",
    creemProductEnv: "CREEM_PRODUCT_SALE_BOOST",
    successRedirect: "/for-sale?boosted=1",
  },
  launch_kit: {
    sku: "launch_kit",
    name: "Launch Kit Pro Pack (1 Product)",
    nameZh: "Launch Kit 全套发布工具包",
    description:
      "Unlimited 6-platform AI launch copy (PH / HN / V2EX / Reddit / X / Jike), 1270×760 PH gallery maker, and directory tracker sync.",
    amountCents: 1900,
    mode: "payment",
    stripePriceEnv: "STRIPE_PRICE_LAUNCH_KIT",
    creemProductEnv: "CREEM_PRODUCT_LAUNCH_KIT",
    successRedirect: "/launch?unlocked=launch_kit",
  },
  dfy_submit: {
    sku: "dfy_submit",
    name: "Done-For-You 50+ Directory Submission",
    nameZh: "50+ 高权重独立站/AI 导航站代提交服务",
    description:
      "We manually & semi-automatically submit your product to 50+ high-DR directories within 72h and deliver a verified backlink report.",
    amountCents: 3900,
    mode: "payment",
    stripePriceEnv: "STRIPE_PRICE_DFY_SUBMIT",
    creemProductEnv: "CREEM_PRODUCT_DFY_SUBMIT",
    successRedirect: "/launch?booked=dfy_submit",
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
  sponsorSlotId?: string | null;
  productId?: string | null;
  productName?: string | null;
  productUrl?: string | null;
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
      metadata: {
        sponsorSlotId: params.sponsorSlotId || null,
        productId: params.productId || null,
        productName: params.productName || null,
        productUrl: params.productUrl || null,
      },
    },
    { onConflict: "provider_session_id" }
  );

  // 2. Fulfill plan upgrades
  if (
    params.sku === "monthly" ||
    params.sku === "yearly" ||
    params.sku === "lifetime"
  ) {
    const planValue = params.sku === "lifetime" ? "lifetime" : "pro";
    const expiresAt =
      params.sku === "lifetime"
        ? null
        : new Date(
            now.getTime() +
              (params.sku === "yearly" ? 366 : 32) * 24 * 60 * 60 * 1000
          ).toISOString();

    if (params.userId) {
      await admin
        .from("profiles")
        .update({
          plan: planValue,
          pro_expires_at: expiresAt,
          payment_provider: params.provider,
          payment_customer_id: params.customerId || null,
        })
        .eq("user_id", params.userId);
    } else if (params.username) {
      await admin
        .from("profiles")
        .update({
          plan: planValue,
          pro_expires_at: expiresAt,
          payment_provider: params.provider,
          payment_customer_id: params.customerId || null,
        })
        .eq("username", params.username.toLowerCase());
    }
  }

  // 3. Fulfill self-serve Sponsor Slot
  if (
    (params.sku === "sponsor_week" || params.sku === "sponsor_month") &&
    params.sponsorSlotId
  ) {
    const days = params.sku === "sponsor_month" ? 30 : 7;
    const endsAt = new Date(
      now.getTime() + days * 24 * 60 * 60 * 1000
    ).toISOString();
    await admin
      .from("sponsor_slots")
      .update({
        status: "active",
        starts_at: now.toISOString(),
        ends_at: endsAt,
      })
      .eq("id", params.sponsorSlotId);
  }

  // 4. Fulfill Micro-SaaS Sale Boost ($29)
  if (params.sku === "sale_boost" && params.productId) {
    const featuredUntil = new Date(
      now.getTime() + 30 * 24 * 60 * 60 * 1000
    ).toISOString();
    await admin
      .from("products")
      .update({
        for_sale: true,
        featured_sale: true,
        featured_until: featuredUntil,
      })
      .eq("id", params.productId);
  }

  // 5. Send Resend payment confirmation & Pro welcome email
  const usd = ((params.amountCents ?? skuDef.amountCents) / 100).toFixed(0);
  if (params.email) {
    await sendPaymentReceiptEmail({
      email: params.email,
      skuName: skuDef.name,
      amountUsd: usd,
      dashboardUrl: `https://indiehackers.cv${skuDef.successRedirect}`,
    }).catch(() => {});
  }

  // 6. Optional Telegram revenue notification to founder
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const ownerChatId = process.env.OWNER_TELEGRAM_CHAT_ID;
  if (botToken && ownerChatId) {
    const msg = [
      `💰 New Payment on indiehackers.cv!`,
      `SKU: ${skuDef.name} ($${usd})`,
      `Provider: ${params.provider}`,
      params.email ? `Buyer: ${params.email}` : "",
      params.productName ? `Product: ${params.productName} ${params.productUrl || ""}` : "",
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
