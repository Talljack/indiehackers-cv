export type Locale = "en" | "zh";

export interface LocalizedText {
  en: string;
  zh: string;
}

export type AvailabilityStatus =
  | "building"
  | "open_to_work"
  | "open_to_acquire"
  | "seeking_cofounder"
  | "sponsor_me";

export type RevenueSource =
  | "stripe_verified"
  | "lemonsqueezy_verified"
  | "polar_verified"
  | "paddle_verified"
  | "revenuecat_verified"
  | "creem_verified"
  | "public_reported";

export type ProductStatus = "active" | "acquired" | "graveyard";

export type ProfileTheme = "minimal" | "terminal" | "paper";

export type StoryCategory =
  | "solo_millionaire"
  | "ai_pivot"
  | "ship_fast"
  | "seo_growth"
  | "micro_saas_exit";

export interface MakerProduct {
  id: string;
  name: string;
  tagline: LocalizedText;
  url?: string;
  coverImage?: string; // real App Store screenshot or website og:image
  icon: string; // emoji or short monogram
  accentColor: string;
  status: ProductStatus;
  mrr: number; // USD / month
  exitPrice?: string; // e.g. "$150k"
  forSale?: boolean;
  askingPrice?: string; // e.g. "$45k (3.5x ARR)"
  slug?: string;
  profitMargin?: number; // e.g. 88 (%)
  monthlyVisitors?: number; // e.g. 12500
  refundRate?: number; // e.g. 1.2 (%)
  newSubs30d?: number; // e.g. 34
  revenueHistory?: { month: string; revenue: number }[];
  handoverNotes?: string;
  saleVerified?: boolean;
  featuredSale?: boolean;
  users?: string; // e.g. "45k+ users"
  launchedYear: number;
  techStack: string[];
  firstDollar?: LocalizedText; // product-specific first-dollar acquisition story
  lesson?: LocalizedText; // especially useful for graveyard / acquired
  hidden?: boolean; // kept in dashboard but not shown on the public CV
}

export interface MilestoneItem {
  year: string;
  title: LocalizedText;
  metric?: string;
}

export interface FounderStory {
  slug: string;
  category: StoryCategory;
  readTimeMinutes: number;
  headline: LocalizedText;
  summary: LocalizedText;
  howFirstDollar: LocalizedText;
  growthPlaybook: LocalizedText[];
  beginnerTakeaways: LocalizedText[];
  featuredQuote: LocalizedText;
  keyMetrics: {
    label: LocalizedText;
    value: string;
  }[];
}

export type LaunchTrophyPlatform =
  | "appstore"
  | "hackernews"
  | "producthunt"
  | "reddit"
  | "v2ex"
  | "x";

export type MakerPlatform =
  | "github"
  | "x"
  | "producthunt"
  | "linkedin"
  | "appstore"
  | "jike"
  | "xiaohongshu"
  | "youtube";

export interface LaunchTrophy {
  id: string;
  platform: LaunchTrophyPlatform;
  title: string;
  url: string;
  metricPrimary: string;
  metricSecondary?: string;
  verificationLevel: "api_verified" | "link_only";
  verifiedAt: string;
}

export interface MakerProfile {
  username: string;
  name: string;
  avatarUrl?: string;
  avatarInitials: string;
  avatarGradient: string;
  location: string;
  bio: LocalizedText;
  tagline: LocalizedText;
  status: AvailabilityStatus;
  theme: ProfileTheme;
  isCurated: boolean;
  isClaimed: boolean;
  revenueSource: RevenueSource;
  verifiedAt?: string;
  totalMrr: number;
  mrrHistory: { month: string; mrr: number }[];
  mrrHistoryIsReal?: boolean;
  githubHeatmapIsReal?: boolean;
  waitlistEnabled?: boolean;
  waitlistHeadline?: string;
  streakWeeks?: number;
  autoSyncEnabled?: boolean;
  shipModeEnabled?: boolean;
  privateMode?: boolean;
  crossPromoEnabled?: boolean;
  crossPromoContact?: string;
  crossPromoPartners?: {
    username: string;
    name: string;
    url: string;
    tagline?: string;
  }[];
  launchTrophies?: LaunchTrophy[];
  xHandle?: string;
  githubHandle?: string;
  linkedinHandle?: string;
  producthuntHandle?: string;
  appstoreUrl?: string;
  jikeUrl?: string;
  xiaohongshuUrl?: string;
  youtubeUrl?: string;
  website?: string;
  activePlatforms?: MakerPlatform[];
  showGithubHeatmap?: boolean;
  showLaunchTrophies?: boolean;
  githubStats: {
    contributionsLastYear: number;
    publicRepos: number;
    totalStars: number;
    /** 12 weeks x 7 days intensity (0-4) */
    heatmap: number[];
    /** Exact daily contributions (up to 26 weeks / 182 days) when synced via GraphQL */
    days?: { date: string; count: number; level: number }[];
    currentStreak?: number;
    longestStreak?: number;
    activeDays?: number;
    bestDayCount?: number;
    bestDayDate?: string;
  };
  techStack: string[];
  products: MakerProduct[];
  milestones: MilestoneItem[];
  story?: FounderStory;
  plan?: "free" | "pro" | "lifetime";
  proExpiresAt?: string;
  customDomain?: string;
  hideBranding?: boolean;
  telegramChatId?: string;
  weeklyDigestEnabled?: boolean;
}

export interface SponsorSlotItem {
  id: string;
  productName: string;
  tagline: string;
  url: string;
  icon: string;
  badgeText: string;
  slotType: "weekly" | "monthly";
  endsAt: string;
  clicks: number;
}
