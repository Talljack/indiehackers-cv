import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getVerifiedProfileMeta,
  mergeVerifiedProfileMeta,
  setUsernamePrivateFlag,
} from "@/lib/app-store";
import { createServerSupabase } from "@/lib/supabase/server";

const partnerSchema = z.object({
  username: z.string().trim().min(1).max(40),
  name: z.string().trim().min(1).max(60),
  url: z
    .string()
    .trim()
    .url()
    .max(200)
    .refine((u) => /^https:\/\//i.test(u), "Only https:// URLs are allowed"),
  tagline: z.string().trim().max(100).optional(),
});

const optionalSafeUrl = z
  .string()
  .trim()
  .max(240)
  .refine(
    (v) => v === "" || /^https?:\/\//i.test(v) || /^@?[a-zA-Z0-9._-]{1,80}$/.test(v),
    "Must be an https:// URL or handle"
  )
  .optional();

const patchSchema = z.object({
  shipModeEnabled: z.boolean().optional(),
  privateMode: z.boolean().optional(),
  linkedinHandle: z.string().trim().max(80).optional(),
  producthuntHandle: z.string().trim().max(60).optional(),
  appstoreUrl: optionalSafeUrl,
  jikeUrl: optionalSafeUrl,
  xiaohongshuUrl: optionalSafeUrl,
  youtubeUrl: optionalSafeUrl,
  activePlatforms: z
    .array(
      z.enum([
        "github",
        "x",
        "producthunt",
        "linkedin",
        "appstore",
        "jike",
        "xiaohongshu",
        "youtube",
      ])
    )
    .max(8)
    .optional(),
  showGithubHeatmap: z.boolean().optional(),
  showLaunchTrophies: z.boolean().optional(),
  crossPromoEnabled: z.boolean().optional(),
  crossPromoContact: z.string().trim().max(120).optional(),
  crossPromoPartners: z.array(partnerSchema).max(6).optional(),
  productCovers: z
    .record(
      z.string().max(120),
      z
        .string()
        .trim()
        .max(600)
        .refine(
          (v) => v === "" || /^https:\/\//i.test(v),
          "Cover image must be an https:// URL"
        )
    )
    .optional(),
});

export async function GET() {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ error: "Auth unavailable" }, { status: 503 });
  }
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { data: prof } = await supabase
    .from("profiles")
    .select("username, plan, total_mrr, revenue_source")
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (!prof?.username) {
    return NextResponse.json({ ok: true, preferences: {} });
  }

  const meta = (await getVerifiedProfileMeta(prof.username)) ?? {};
  const isVerifiedRevenue =
    prof.revenue_source && prof.revenue_source !== "public_reported";
  const isPro = prof.plan === "pro" || prof.plan === "lifetime";
  const crossPromoEligible =
    isPro || (Boolean(isVerifiedRevenue) && Number(prof.total_mrr || 0) >= 100);

  return NextResponse.json({
    ok: true,
    crossPromoEligible,
    preferences: {
      shipModeEnabled: Boolean(meta.shipModeEnabled),
      privateMode: Boolean(meta.privateMode),
      linkedinHandle: meta.linkedinHandle || "",
      producthuntHandle: meta.producthuntHandle || "",
      appstoreUrl: meta.appstoreUrl || "",
      jikeUrl: meta.jikeUrl || "",
      xiaohongshuUrl: meta.xiaohongshuUrl || "",
      youtubeUrl: meta.youtubeUrl || "",
      activePlatforms: Array.isArray(meta.activePlatforms)
        ? meta.activePlatforms
        : undefined,
      showGithubHeatmap: meta.showGithubHeatmap !== false,
      showLaunchTrophies: meta.showLaunchTrophies !== false,
      crossPromoEnabled: Boolean(meta.crossPromoEnabled),
      crossPromoContact: meta.crossPromoContact || "",
      crossPromoPartners: meta.crossPromoPartners || [],
      productCovers: meta.productCovers || {},
    },
  });
}

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ error: "Auth unavailable" }, { status: 503 });
  }
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = patchSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid preferences payload." },
      { status: 400 }
    );
  }

  const { data: prof } = await supabase
    .from("profiles")
    .select("username, plan, total_mrr, revenue_source")
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (!prof?.username) {
    return NextResponse.json(
      { error: "Save your profile username first." },
      { status: 400 }
    );
  }

  const isVerifiedRevenue =
    prof.revenue_source && prof.revenue_source !== "public_reported";
  const isPro = prof.plan === "pro" || prof.plan === "lifetime";
  const crossPromoEligible =
    isPro || (Boolean(isVerifiedRevenue) && Number(prof.total_mrr || 0) >= 100);

  if (
    (parsed.data.crossPromoEnabled ||
      (parsed.data.crossPromoPartners &&
        parsed.data.crossPromoPartners.length > 0)) &&
    !crossPromoEligible
  ) {
    return NextResponse.json(
      {
        error:
          "Verified MRR >= $100/mo or Pro plan is required to enable Cross-Promo DoFollow links.",
        code: "ELIGIBILITY_REQUIRED",
      },
      { status: 403 }
    );
  }

  const ok = await mergeVerifiedProfileMeta(prof.username, parsed.data);
  if (!ok) {
    return NextResponse.json(
      { error: "Failed to save preferences." },
      { status: 500 }
    );
  }

  if (typeof parsed.data.privateMode === "boolean") {
    await setUsernamePrivateFlag(prof.username, parsed.data.privateMode);
  }

  return NextResponse.json({
    ok: true,
    crossPromoEligible,
    preferences: parsed.data,
  });
}
