import { getAllStories, getStoryBySlug } from "@/data/curated-makers";
import { createServerSupabase } from "@/lib/supabase/server";
import { generateHeatmap } from "@/lib/utils";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { createPublicSupabase } from "@/lib/supabase/public";
import type {
  FounderStory,
  LocalizedText,
  MakerProduct,
  MakerProfile,
  StoryCategory,
} from "@/types/profile";

export interface StoryEntry {
  maker: MakerProfile;
  story: FounderStory;
  source: "curated" | "supabase";
}

interface DbCuratedStoryRow {
  slug: string;
  maker_username: string;
  maker_name: string;
  maker_location: string | null;
  x_handle: string | null;
  website: string | null;
  total_mrr: number | null;
  category: StoryCategory | null;
  read_time_minutes: number | null;
  headline_en: string;
  headline_zh: string;
  summary_en: string;
  summary_zh: string;
  how_first_dollar_en: string;
  how_first_dollar_zh: string;
  featured_quote_en: string | null;
  featured_quote_zh: string | null;
  growth_playbook: unknown;
  beginner_takeaways: unknown;
  key_metrics: unknown;
  products: unknown;
  tech_stack: string[] | null;
}

function mapDbStoryRow(row: DbCuratedStoryRow): StoryEntry {
  const mrr = Number(row.total_mrr || 0);
  const initials = row.maker_name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const products: MakerProduct[] = Array.isArray(row.products)
    ? (row.products as Record<string, unknown>[]).map((p, idx) => ({
        id: String(p.id || `${row.slug}-p-${idx}`),
        name: String(p.name || row.maker_name),
        tagline: {
          en: String(
            (p.tagline as LocalizedText | undefined)?.en ||
              p.taglineEn ||
              row.summary_en
          ),
          zh: String(
            (p.tagline as LocalizedText | undefined)?.zh ||
              p.taglineZh ||
              row.summary_zh
          ),
        },
        url: p.url ? String(p.url) : row.website || undefined,
        icon: String(p.icon || "🚀"),
        accentColor: "#10B981",
        status:
          p.status === "acquired" || p.status === "graveyard"
            ? p.status
            : "active",
        mrr: Number(p.mrr ?? mrr),
        exitPrice: p.exitPrice ? String(p.exitPrice) : undefined,
        launchedYear: Number(p.launchedYear || new Date().getFullYear()),
        techStack: Array.isArray(p.techStack)
          ? (p.techStack as string[])
          : row.tech_stack || [],
      }))
    : [];

  const story: FounderStory = {
    slug: row.slug,
    category: row.category || "ship_fast",
    readTimeMinutes: Number(row.read_time_minutes || 5),
    headline: { en: row.headline_en, zh: row.headline_zh || row.headline_en },
    summary: { en: row.summary_en, zh: row.summary_zh || row.summary_en },
    howFirstDollar: {
      en: row.how_first_dollar_en,
      zh: row.how_first_dollar_zh || row.how_first_dollar_en,
    },
    featuredQuote: {
      en: row.featured_quote_en || row.summary_en,
      zh: row.featured_quote_zh || row.summary_zh,
    },
    growthPlaybook: Array.isArray(row.growth_playbook)
      ? (row.growth_playbook as LocalizedText[])
      : [],
    beginnerTakeaways: Array.isArray(row.beginner_takeaways)
      ? (row.beginner_takeaways as LocalizedText[])
      : [],
    keyMetrics: Array.isArray(row.key_metrics)
      ? (row.key_metrics as { label: LocalizedText; value: string }[])
      : [],
  };

  const maker: MakerProfile = {
    username: row.maker_username,
    name: row.maker_name,
    avatarInitials: initials || "IH",
    avatarGradient: "from-emerald-500 to-cyan-600",
    location: row.maker_location || "Remote",
    tagline: { en: row.summary_en, zh: row.summary_zh || row.summary_en },
    bio: { en: row.summary_en, zh: row.summary_zh || row.summary_en },
    status: "building",
    theme: "terminal",
    isCurated: true,
    isClaimed: false,
    revenueSource: "public_reported",
    totalMrr: mrr,
    mrrHistory: [],
    xHandle: row.x_handle || undefined,
    website: row.website || undefined,
    showGithubHeatmap: false,
    githubStats: {
      contributionsLastYear: 0,
      publicRepos: 0,
      totalStars: 0,
      heatmap: [],
    },
    techStack: row.tech_stack || ["Next.js", "TypeScript"],
    products,
    milestones: [],
    story,
  };

  return { maker, story, source: "supabase" };
}

async function fetchMergedStoriesUncached(): Promise<StoryEntry[]> {
  const staticEntries: StoryEntry[] = getAllStories().map((s) => ({
    ...s,
    source: "curated",
  }));

  try {
    const supabase = createPublicSupabase();
    if (!supabase) return staticEntries;

    const { data, error } = await supabase
      .from("curated_stories")
      .select("*")
      .eq("published", true)
      .order("created_at", { ascending: false })
      .limit(100);

    if (error || !data) return staticEntries;

    const dbEntries = (data as DbCuratedStoryRow[]).map(mapDbStoryRow);
    const dbSlugs = new Set(dbEntries.map((e) => e.story.slug));
    return [
      ...dbEntries,
      ...staticEntries.filter((e) => !dbSlugs.has(e.story.slug)),
    ];
  } catch {
    return staticEntries;
  }
}

const getCachedMergedStories = unstable_cache(
  fetchMergedStoriesUncached,
  ["ihcv-merged-stories-v1"],
  { revalidate: 120, tags: ["stories"] }
);

export async function getMergedStories(): Promise<StoryEntry[]> {
  return getCachedMergedStories();
}

export const getMergedStoryBySlug = cache(async function getMergedStoryBySlug(
  slug: string
): Promise<StoryEntry | null> {
  try {
    const supabase = createPublicSupabase();
    if (supabase) {
      const { data } = await supabase
        .from("curated_stories")
        .select("*")
        .eq("slug", slug)
        .eq("published", true)
        .maybeSingle();

      if (data) {
        return mapDbStoryRow(data as DbCuratedStoryRow);
      }
    }
  } catch {
    // fallback to curated static stories
  }

  const found = getStoryBySlug(slug);
  if (!found) return null;
  return { ...found, source: "curated" };
});

export async function getViewerPlan(): Promise<"free" | "pro" | "lifetime"> {
  try {
    const supabase = await createServerSupabase();
    if (!supabase) return "free";
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return "free";

    const { data: profile } = await supabase
      .from("profiles")
      .select("plan, pro_expires_at")
      .eq("user_id", auth.user.id)
      .maybeSingle();

    if (!profile) return "free";
    if (profile.plan === "lifetime") return "lifetime";
    if (profile.plan === "pro") {
      if (
        !profile.pro_expires_at ||
        new Date(profile.pro_expires_at).getTime() > Date.now()
      ) {
        return "pro";
      }
    }
    return "free";
  } catch {
    return "free";
  }
}
