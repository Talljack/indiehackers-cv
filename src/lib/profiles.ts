import { CURATED_MAKERS, getCuratedMaker } from "@/data/curated-makers";
import { getPrivateUsernames, getVerifiedProfileMeta } from "@/lib/app-store";
import { getMergedStories } from "@/lib/stories";
import { createServerSupabase } from "@/lib/supabase/server";
import type { MakerProfile, MakerProduct, SponsorSlotItem } from "@/types/profile";

interface DbProfileRow {
  username: string;
  name: string;
  avatar_url: string | null;
  location: string | null;
  tagline_en: string | null;
  tagline_zh: string | null;
  bio_en: string | null;
  bio_zh: string | null;
  status: MakerProfile["status"] | null;
  theme: MakerProfile["theme"] | null;
  is_curated: boolean | null;
  is_claimed: boolean | null;
  revenue_source: MakerProfile["revenueSource"] | null;
  total_mrr: number | null;
  x_handle: string | null;
  github_handle: string | null;
  website: string | null;
  github_contributions: number | null;
  github_repos: number | null;
  github_stars: number | null;
  tech_stack: string[] | null;
  milestones?: unknown;
  telegram_chat_id?: string | null;
  weekly_digest_enabled?: boolean | null;
  plan?: "free" | "pro" | "lifetime" | null;
  pro_expires_at?: string | null;
  custom_domain?: string | null;
  hide_branding?: boolean | null;
  products?: DbProductRow[];
}

interface DbProductRow {
  id: string;
  name: string;
  tagline_en: string | null;
  tagline_zh: string | null;
  url: string | null;
  icon: string | null;
  accent_color: string | null;
  status: MakerProduct["status"] | null;
  mrr: number | null;
  exit_price: string | null;
  for_sale?: boolean | null;
  asking_price?: string | null;
  slug?: string | null;
  profit_margin?: number | null;
  monthly_visitors?: number | null;
  refund_rate?: number | null;
  new_subs_30d?: number | null;
  revenue_history?: unknown;
  handover_notes?: string | null;
  sale_verified?: boolean | null;
  featured_sale?: boolean | null;
  featured_until?: string | null;
  users_label: string | null;
  launched_year: number | null;
  tech_stack: string[] | null;
  lesson_en: string | null;
  lesson_zh: string | null;
  hidden?: boolean | null;
  sort_order?: number | null;
}

function mapDbRowToProfile(row: DbProfileRow): MakerProfile {
  const initials = row.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const products: MakerProduct[] = [...(row.products ?? [])]
    .filter((p) => !p.hidden)
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .map((p) => ({
    id: p.id,
    name: p.name,
    tagline: {
      en: p.tagline_en || "",
      zh: p.tagline_zh || p.tagline_en || "",
    },
    url: p.url || undefined,
    icon: p.icon || "🚀",
    accentColor: p.accent_color || "#10B981",
    status: p.status || "active",
    mrr: p.mrr ?? 0,
    exitPrice: p.exit_price || undefined,
    forSale: Boolean(p.for_sale),
    askingPrice: p.asking_price || undefined,
    slug: p.slug || undefined,
    profitMargin: p.profit_margin != null ? Number(p.profit_margin) : undefined,
    monthlyVisitors:
      p.monthly_visitors != null ? Number(p.monthly_visitors) : undefined,
    refundRate: p.refund_rate != null ? Number(p.refund_rate) : undefined,
    newSubs30d: p.new_subs_30d != null ? Number(p.new_subs_30d) : undefined,
    revenueHistory: Array.isArray(p.revenue_history)
      ? (p.revenue_history as { month: string; revenue: number }[])
      : undefined,
    handoverNotes: p.handover_notes || undefined,
    saleVerified: Boolean(p.sale_verified),
    featuredSale:
      Boolean(p.featured_sale) &&
      (!p.featured_until || new Date(p.featured_until).getTime() > Date.now()),
    users: p.users_label || undefined,
    launchedYear: p.launched_year ?? new Date().getFullYear(),
    techStack: p.tech_stack ?? [],
    lesson:
      p.lesson_en || p.lesson_zh
        ? {
            en: p.lesson_en || p.lesson_zh || "",
            zh: p.lesson_zh || p.lesson_en || "",
          }
        : undefined,
  }));

  const mrr = row.total_mrr ?? 0;
  const nowMonth = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ][new Date().getUTCMonth()];

  return {
    username: row.username,
    name: row.name,
    avatarUrl: row.avatar_url || undefined,
    avatarInitials: initials || "IH",
    avatarGradient: "from-emerald-500 to-cyan-600",
    location: row.location || "Remote",
    tagline: {
      en: row.tagline_en || "Independent software maker",
      zh: row.tagline_zh || row.tagline_en || "独立软件开发者",
    },
    bio: {
      en: row.bio_en || "",
      zh: row.bio_zh || row.bio_en || "",
    },
    status: row.status || "building",
    theme: row.theme || "minimal",
    isCurated: Boolean(row.is_curated),
    isClaimed: row.is_claimed ?? true,
    revenueSource: row.revenue_source || "public_reported",
    totalMrr: mrr,
    mrrHistory: mrr > 0 ? [{ month: nowMonth, mrr }] : [],
    mrrHistoryIsReal: false,
    githubHeatmapIsReal: false,
    xHandle: row.x_handle || undefined,
    githubHandle: row.github_handle || undefined,
    website: row.website || undefined,
    telegramChatId: row.telegram_chat_id || undefined,
    weeklyDigestEnabled:
      (row.plan === "pro" || row.plan === "lifetime") &&
      Boolean(row.weekly_digest_enabled),
    plan: row.plan || "free",
    proExpiresAt: row.pro_expires_at || undefined,
    customDomain:
      row.plan === "pro" || row.plan === "lifetime"
        ? row.custom_domain || undefined
        : undefined,
    hideBranding:
      (row.plan === "pro" || row.plan === "lifetime") &&
      Boolean(row.hide_branding),
    githubStats: {
      contributionsLastYear: row.github_contributions ?? 0,
      publicRepos: row.github_repos ?? 0,
      totalStars: row.github_stars ?? 0,
      heatmap: new Array<number>(84).fill(0),
    },
    techStack: row.tech_stack ?? ["Next.js", "TypeScript", "Supabase"],
    products,
    milestones: Array.isArray(row.milestones)
      ? (row.milestones as MakerProfile["milestones"]).filter(
          (m) => m && typeof m.year === "string" && m.title
        )
      : [],
  };
}

export async function getAllMakers(): Promise<MakerProfile[]> {
  try {
    const supabase = await createServerSupabase();
    if (!supabase) return CURATED_MAKERS;

    const { data, error } = await supabase
      .from("profiles")
      .select("*, products(*)")
      .order("total_mrr", { ascending: false })
      .limit(100);

    if (error || !data) return CURATED_MAKERS;

    const privateSet = await getPrivateUsernames();
    const dbProfiles = (data as DbProfileRow[])
      .map(mapDbRowToProfile)
      .filter((p) => !privateSet.has(p.username.toLowerCase()));
    const dbUsernames = new Set(dbProfiles.map((p) => p.username.toLowerCase()));
    const merged = [
      ...dbProfiles,
      ...CURATED_MAKERS.filter((c) => !dbUsernames.has(c.username.toLowerCase())),
    ];
    return merged.sort((a, b) => b.totalMrr - a.totalMrr);
  } catch {
    return CURATED_MAKERS;
  }
}

export async function getMakerByUsername(
  username: string
): Promise<MakerProfile | null> {
  const normalized = username.toLowerCase();
  try {
    const supabase = await createServerSupabase();
    if (supabase) {
      const { data } = await supabase
        .from("profiles")
        .select("*, products(*)")
        .eq("username", normalized)
        .maybeSingle();

      if (data) {
        const mapped = mapDbRowToProfile(data as DbProfileRow);
        const meta = await getVerifiedProfileMeta(normalized);
        if (meta) {
          if (meta.verifiedAt) mapped.verifiedAt = meta.verifiedAt;
          if (Array.isArray(meta.mrrHistory) && meta.mrrHistory.length > 0) {
            mapped.mrrHistory = meta.mrrHistory;
            mapped.mrrHistoryIsReal = true;
          }
          if (Array.isArray(meta.githubHeatmap) && meta.githubHeatmap.length === 84) {
            mapped.githubStats.heatmap = meta.githubHeatmap;
            mapped.githubHeatmapIsReal = true;
          }
          if (Array.isArray(meta.githubDays) && meta.githubDays.length > 0) {
            mapped.githubStats.days = meta.githubDays;
            mapped.githubHeatmapIsReal = true;
          }
          if (meta.githubStreakStats) {
            mapped.githubStats.currentStreak = meta.githubStreakStats.currentStreak;
            mapped.githubStats.longestStreak = meta.githubStreakStats.longestStreak;
            mapped.githubStats.activeDays = meta.githubStreakStats.activeDays;
            mapped.githubStats.bestDayCount = meta.githubStreakStats.bestDayCount;
            mapped.githubStats.bestDayDate = meta.githubStreakStats.bestDayDate;
          }
          if (typeof meta.githubContributions === "number" && meta.githubContributions > 0) {
            mapped.githubStats.contributionsLastYear = meta.githubContributions;
          }
          if (typeof meta.waitlistEnabled === "boolean") {
            mapped.waitlistEnabled = meta.waitlistEnabled;
          }
          if (meta.waitlistHeadline) {
            mapped.waitlistHeadline = meta.waitlistHeadline;
          }
          if (typeof meta.autoSyncEnabled === "boolean") {
            mapped.autoSyncEnabled = meta.autoSyncEnabled;
          }
          if (typeof meta.shipModeEnabled === "boolean") {
            mapped.shipModeEnabled = meta.shipModeEnabled;
          }
          if (typeof meta.privateMode === "boolean") {
            mapped.privateMode = meta.privateMode;
          }
          if (meta.linkedinHandle) {
            mapped.linkedinHandle = meta.linkedinHandle;
          }
          if (meta.producthuntHandle) {
            mapped.producthuntHandle = meta.producthuntHandle;
          }
          if (meta.appstoreUrl) {
            mapped.appstoreUrl = meta.appstoreUrl;
          }
          if (meta.jikeUrl) {
            mapped.jikeUrl = meta.jikeUrl;
          }
          if (meta.xiaohongshuUrl) {
            mapped.xiaohongshuUrl = meta.xiaohongshuUrl;
          }
          if (meta.youtubeUrl) {
            mapped.youtubeUrl = meta.youtubeUrl;
          }
          if (Array.isArray(meta.activePlatforms)) {
            mapped.activePlatforms = meta.activePlatforms;
          }
          if (typeof meta.showGithubHeatmap === "boolean") {
            mapped.showGithubHeatmap = meta.showGithubHeatmap;
          }
          if (typeof meta.showLaunchTrophies === "boolean") {
            mapped.showLaunchTrophies = meta.showLaunchTrophies;
          }
          if (typeof meta.crossPromoEnabled === "boolean") {
            mapped.crossPromoEnabled = meta.crossPromoEnabled;
          }
          if (meta.crossPromoContact) {
            mapped.crossPromoContact = meta.crossPromoContact;
          }
          if (Array.isArray(meta.crossPromoPartners)) {
            mapped.crossPromoPartners = meta.crossPromoPartners;
          }
          if (Array.isArray(meta.launchTrophies)) {
            mapped.launchTrophies = meta.launchTrophies;
          }
          if (meta.productCovers && typeof meta.productCovers === "object") {
            const covers = meta.productCovers;
            mapped.products = mapped.products.map((p) => {
              const cover =
                covers[p.id] ||
                (p.slug ? covers[p.slug] : undefined) ||
                covers[p.name];
              return cover && /^https:\/\//i.test(cover)
                ? { ...p, coverImage: cover }
                : p;
            });
          }
        }
        return mapped;
      }
    }
  } catch {
    // Fallback to curated list
  }

  const curated = getCuratedMaker(normalized);
  if (curated) return curated;

  // Also resolve founders from auto-curated Supabase stories so clicking their name opens a rich CV
  try {
    const stories = await getMergedStories();
    const matched = stories.find(
      (s) => s.maker.username.toLowerCase() === normalized
    );
    if (matched) return matched.maker;
  } catch {
    // ignore
  }

  return null;
}

export async function getActiveSponsorSlots(): Promise<SponsorSlotItem[]> {
  try {
    const supabase = await createServerSupabase();
    if (!supabase) return [];
    const { data, error } = await supabase
      .from("sponsor_slots")
      .select("id, product_name, tagline, url, icon, badge_text, slot_type, ends_at, clicks")
      .eq("status", "active")
      .gt("ends_at", new Date().toISOString())
      .order("created_at", { ascending: false })
      .limit(6);

    if (error || !data) return [];
    return data.map((row) => ({
      id: String(row.id),
      productName: String(row.product_name),
      tagline: String(row.tagline),
      url: String(row.url),
      icon: String(row.icon || "🚀"),
      badgeText: String(row.badge_text || "SPONSOR"),
      slotType: row.slot_type === "monthly" ? "monthly" : "weekly",
      endsAt: String(row.ends_at),
      clicks: Number(row.clicks || 0),
    }));
  } catch {
    return [];
  }
}
