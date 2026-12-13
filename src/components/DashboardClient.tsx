"use client";

import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Archive,
  BadgeCheck,
  BarChart3,
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  CreditCard,
  Crown,
  Download,
  ExternalLink,
  GitCommitHorizontal,
  Globe,
  Image as ImageIcon,
  Inbox,
  Loader2,
  Lock,
  Mail,
  MousePointerClick,
  Plus,
  Save,
  Settings,
  Share2,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  UserCog,
  Eye,
  EyeOff,
  X,
} from "lucide-react";
import type {
  AvailabilityStatus,
  MakerPlatform,
  MakerProduct,
  MakerProfile,
  ProductStatus,
  ProfileTheme,
} from "@/types/profile";
import { useI18n } from "@/lib/i18n/context";
import {
  getLocalAnalyticsSummary,
  type AnalyticsSummary,
} from "@/lib/analytics";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { AuthPanel } from "@/components/AuthPanel";
import { StoryCuratorStudio } from "@/components/StoryCuratorStudio";
import { WeeklyDigestStudio } from "@/components/WeeklyDigestStudio";
import { LaunchTrophiesStudio } from "@/components/LaunchTrophiesStudio";
import { LiveCardPreview } from "@/components/LiveCardPreview";
import { ProductIcon } from "@/components/ProductIcon";
import { cn, formatMrr, generateHeatmap, slugifyUsername } from "@/lib/utils";

const LOCAL_PROFILES_KEY = "ihcv_local_profiles_v1";

type TabKey =
  | "profile"
  | "products"
  | "verify"
  | "digest"
  | "curate"
  | "inbox"
  | "analytics"
  | "share"
  | "settings";

interface InquiryRecord {
  id: string;
  profile_username: string;
  sender_name: string;
  sender_email: string;
  intent: "hire" | "acquire" | "sponsor" | "collab";
  budget: string | null;
  message: string;
  product_name?: string | null;
  nda_accepted?: boolean;
  buyer_social?: string | null;
  funding_type?: string | null;
  status: "new" | "replied" | "archived";
  created_at: string;
}

function createDefaultProfile(username: string): MakerProfile {
  const clean = slugifyUsername(username) || "alex";
  return {
    username: clean,
    name: clean.charAt(0).toUpperCase() + clean.slice(1),
    avatarInitials: clean.slice(0, 2).toUpperCase(),
    avatarGradient: "from-emerald-500 to-cyan-600",
    location: "Remote · Global",
    tagline: {
      en: "Indie hacker shipping focused SaaS tools in public.",
      zh: "持续 Build in Public 的独立开发者，专注做小而美的 SaaS 产品。",
    },
    bio: {
      en: "Documenting every launch, revenue milestone, and lesson learned on indiehackers.cv.",
      zh: "在 indiehackers.cv 记录每一次产品上线、收入里程碑和踩坑复盘。",
    },
    status: "building",
    theme: "minimal",
    isCurated: false,
    isClaimed: true,
    revenueSource: "public_reported",
    totalMrr: 0,
    mrrHistory: [],
    mrrHistoryIsReal: false,
    githubHeatmapIsReal: false,
    waitlistEnabled: true,
    waitlistHeadline: "Join the early-access waitlist for my upcoming MVP",
    xHandle: clean,
    githubHandle: clean,
    website: "",
    githubStats: {
      contributionsLastYear: 0,
      publicRepos: 0,
      totalStars: 0,
      heatmap: new Array<number>(84).fill(0),
    },
    techStack: ["Next.js", "TypeScript", "Tailwind CSS", "Supabase", "Stripe"],
    products: [
      {
        id: "prod-1",
        name: "My First Micro-SaaS",
        tagline: {
          en: "Building my first MVP in public — join the early waitlist.",
          zh: "正在公开打造我的第一个 MVP，欢迎加入早鸟体验名单。",
        },
        url: "",
        icon: "🛠️",
        accentColor: "#10B981",
        status: "active",
        mrr: 0,
        launchedYear: new Date().getFullYear(),
        techStack: ["Next.js", "Supabase"],
      },
    ],
    milestones: [
      {
        year: String(new Date().getFullYear()),
        title: {
          en: "Claimed my indiehackers.cv Proof-of-Work page & started building in public.",
          zh: "领下 indiehackers.cv 专属履历短链，正式开启 Build in Public。",
        },
        metric: "Day 1",
      },
    ],
  };
}

export function DashboardClient() {
  const { locale, dict } = useI18n();
  const isZh = locale === "zh";
  const searchParams = useSearchParams();
  const claimParam = slugifyUsername(searchParams.get("claim") || "");
  const upgradedParam = searchParams.get("upgraded");
  const supabaseReady = isSupabaseConfigured();

  const [activeTab, setActiveTab] = useState<TabKey>("profile");
  const [profile, setProfile] = useState<MakerProfile>(() =>
    createDefaultProfile(claimParam || "alex")
  );
  const [stackInput, setStackInput] = useState(profile.techStack.join(", "));
  const [savedToast, setSavedToast] = useState(false);
  const [copiedBadge, setCopiedBadge] = useState(false);
  const [copiedToken, setCopiedToken] = useState(false);
  const [aiPolishing, setAiPolishing] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  // Claim verification state
  const [claimInfo, setClaimInfo] = useState<{
    token: string;
    isCurated: boolean;
    curatedName: string | null;
    metaTag: string;
    bioSnippet: string;
  } | null>(null);
  const [claimMethod, setClaimMethod] = useState<
    "meta_tag" | "github_bio" | "x_bio"
  >("meta_tag");
  const [claimTargetUrl, setClaimTargetUrl] = useState("");
  const [claimGithub, setClaimGithub] = useState("");
  const [claimLoading, setClaimLoading] = useState(false);
  const [claimMsg, setClaimMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Analytics state
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  const [stripeProvider, setStripeProvider] = useState<
    "stripe" | "lemonsqueezy" | "polar" | "paddle" | "revenuecat" | "creem"
  >("stripe");
  const [stripeKey, setStripeKey] = useState("");
  const [stripeLoading, setStripeLoading] = useState(false);
  const [stripeMsg, setStripeMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // 1-Click GitHub Auto-Import CV state
  const [importGithubHandle, setImportGithubHandle] = useState("");
  const [importingGithub, setImportingGithub] = useState(false);
  const [importMsg, setImportMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // 1-Click Product Import (App Store / GitHub / Website URL)
  const [importProductUrl, setImportProductUrl] = useState("");
  const [importingProduct, setImportingProduct] = useState(false);
  const [importProductMsg, setImportProductMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  // Batch import review: pick which live apps to add before merging
  const [pendingImport, setPendingImport] = useState<{
    products: MakerProduct[];
    selected: string[];
    artistName?: string;
  } | null>(null);
  // Unsaved-changes tracking (snapshot of last loaded / saved profile)
  const [savedSnapshot, setSavedSnapshot] = useState<string | null>(null);
  // Live vanity-handle availability
  const [handleStatus, setHandleStatus] = useState<
    "idle" | "checking" | "free" | "own" | "taken" | "reserved" | "invalid" | "curated"
  >("idle");
  // Avatar upload
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarMsg, setAvatarMsg] = useState<string | null>(null);
  // Account settings
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [accountMsg, setAccountMsg] = useState<string | null>(null);
  // Onboarding: has the maker shared their CV at least once?
  const [hasShared, setHasShared] = useState(false);
  const [onboardingHidden, setOnboardingHidden] = useState(false);

  // Business Leads Inbox state
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [inquiriesLoading, setInquiriesLoading] = useState(false);
  const [copiedJsonApi, setCopiedJsonApi] = useState(false);

  // Live Proof Embed Widget state
  const [widgetTheme, setWidgetTheme] = useState<"dark" | "light">("dark");
  const [widgetPosition, setWidgetPosition] = useState<
    "bottom-right" | "bottom-left"
  >("bottom-right");
  const [copiedWidget, setCopiedWidget] = useState(false);

  // Milestone Card Studio + AI Build-in-Public Post Generator state
  const [milestoneType, setMilestoneType] = useState<
    "first_dollar" | "mrr_milestone" | "new_launch" | "graveyard_lesson"
  >("mrr_milestone");
  const [milestoneMetric, setMilestoneMetric] = useState("$1,200/mo");
  const [milestoneHeadline, setMilestoneHeadline] = useState(
    "Crossed a new monthly recurring revenue milestone!"
  );
  const [milestoneSubtext, setMilestoneSubtext] = useState(
    "Building in public, shipping focused micro-SaaS tools every week."
  );
  const [generatingPosts, setGeneratingPosts] = useState(false);
  const [generatedPosts, setGeneratedPosts] = useState<{
    x: string;
    jike: string;
    xhs: string;
    provider?: string;
  } | null>(null);
  const [copiedPlatform, setCopiedPlatform] = useState<string | null>(null);

  const [githubInput, setGithubInput] = useState(profile.githubHandle || "");
  const [githubLoading, setGithubLoading] = useState(false);
  const [githubMsg, setGithubMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [githubPreviewVer, setGithubPreviewVer] = useState(0);
  const [copiedHeatmapMd, setCopiedHeatmapMd] = useState(false);

  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [authChecked, setAuthChecked] = useState(!supabaseReady);
  const [authReloadKey, setAuthReloadKey] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [saveMsg, setSaveMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const [saveStripeAutoSync, setSaveStripeAutoSync] = useState(false);
  const [waitlistEntries, setWaitlistEntries] = useState<
    { email: string; note?: string; productName?: string; createdAt: string }[]
  >([]);
  const [waitlistEnabled, setWaitlistEnabled] = useState(true);
  const [waitlistHeadline, setWaitlistHeadline] = useState("");
  const [waitlistSaving, setWaitlistSaving] = useState(false);
  const [shipModeEnabled, setShipModeEnabled] = useState(false);
  const [privateMode, setPrivateMode] = useState(false);
  const [activePlatforms, setActivePlatforms] = useState<MakerPlatform[]>([
    "x",
    "producthunt",
    "github",
  ]);
  const activePlatformsRef = useRef<MakerPlatform[]>(activePlatforms);
  activePlatformsRef.current = activePlatforms;
  const [showGithubHeatmap, setShowGithubHeatmap] = useState(true);
  const [showLaunchTrophies, setShowLaunchTrophies] = useState(true);
  const [showClaimCard, setShowClaimCard] = useState(Boolean(claimParam));
  const [showSecondaryLang, setShowSecondaryLang] = useState(false);
  const [showRevenueVerify, setShowRevenueVerify] = useState(false);
  const savingProfileRef = useRef(false);
  const deferredProfile = useDeferredValue(profile);
  const [crossPromoEligible, setCrossPromoEligible] = useState(false);
  const [crossPromoEnabled, setCrossPromoEnabled] = useState(false);
  const [crossPromoContact, setCrossPromoContact] = useState("");
  const [crossPromoPartners, setCrossPromoPartners] = useState<
    { username: string; name: string; url: string; tagline?: string }[]
  >([]);
  const [newPartnerName, setNewPartnerName] = useState("");
  const [newPartnerUrl, setNewPartnerUrl] = useState("");
  const [prefsSaving, setPrefsSaving] = useState(false);
  const [prefsMsg, setPrefsMsg] = useState<string | null>(null);

  const isPro = profile.plan === "pro" || profile.plan === "lifetime";

  useEffect(() => {
    if (!userEmail) return;
    fetch("/api/waitlist")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        if (Array.isArray(d.entries)) setWaitlistEntries(d.entries);
        if (typeof d.waitlistEnabled === "boolean") {
          setWaitlistEnabled(d.waitlistEnabled);
        }
        if (typeof d.waitlistHeadline === "string") {
          setWaitlistHeadline(d.waitlistHeadline);
        }
      })
      .catch(() => {});

    fetch("/api/profile/preferences")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        setCrossPromoEligible(Boolean(d.crossPromoEligible));
        if (d.preferences) {
          setShipModeEnabled(Boolean(d.preferences.shipModeEnabled));
          setPrivateMode(Boolean(d.preferences.privateMode));
          if (Array.isArray(d.preferences.activePlatforms)) {
            setActivePlatforms(d.preferences.activePlatforms as MakerPlatform[]);
          } else {
            const inferred: MakerPlatform[] = [];
            if (profile.xHandle) inferred.push("x");
            if (d.preferences.producthuntHandle || profile.producthuntHandle)
              inferred.push("producthunt");
            if (d.preferences.linkedinHandle || profile.linkedinHandle)
              inferred.push("linkedin");
            if (d.preferences.showGithubHeatmap !== false && profile.githubHandle)
              inferred.push("github");
            if (d.preferences.appstoreUrl || profile.appstoreUrl)
              inferred.push("appstore");
            if (d.preferences.jikeUrl || profile.jikeUrl)
              inferred.push("jike");
            if (d.preferences.xiaohongshuUrl || profile.xiaohongshuUrl)
              inferred.push("xiaohongshu");
            if (d.preferences.youtubeUrl || profile.youtubeUrl)
              inferred.push("youtube");
            if (inferred.length > 0) setActivePlatforms(inferred);
          }
          setShowGithubHeatmap(d.preferences.showGithubHeatmap !== false);
          setShowLaunchTrophies(d.preferences.showLaunchTrophies !== false);
          if (
            d.preferences.linkedinHandle ||
            d.preferences.producthuntHandle ||
            d.preferences.appstoreUrl ||
            d.preferences.jikeUrl ||
            d.preferences.xiaohongshuUrl ||
            d.preferences.youtubeUrl
          ) {
            setProfile((prev) => ({
              ...prev,
              linkedinHandle: d.preferences.linkedinHandle || prev.linkedinHandle,
              producthuntHandle: d.preferences.producthuntHandle || prev.producthuntHandle,
              appstoreUrl: d.preferences.appstoreUrl || prev.appstoreUrl,
              jikeUrl: d.preferences.jikeUrl || prev.jikeUrl,
              xiaohongshuUrl: d.preferences.xiaohongshuUrl || prev.xiaohongshuUrl,
              youtubeUrl: d.preferences.youtubeUrl || prev.youtubeUrl,
            }));
          }
          setCrossPromoEnabled(Boolean(d.preferences.crossPromoEnabled));
          setCrossPromoContact(d.preferences.crossPromoContact || "");
          if (Array.isArray(d.preferences.crossPromoPartners)) {
            setCrossPromoPartners(d.preferences.crossPromoPartners);
          }
        }
      })
      .catch(() => {});
  }, [userEmail]);

  const handleSaveProfilePreferences = async (patch: {
    shipModeEnabled?: boolean;
    privateMode?: boolean;
    linkedinHandle?: string;
    producthuntHandle?: string;
    appstoreUrl?: string;
    jikeUrl?: string;
    xiaohongshuUrl?: string;
    youtubeUrl?: string;
    activePlatforms?: MakerPlatform[];
    showGithubHeatmap?: boolean;
    showLaunchTrophies?: boolean;
    crossPromoEnabled?: boolean;
    crossPromoContact?: string;
    crossPromoPartners?: {
      username: string;
      name: string;
      url: string;
      tagline?: string;
    }[];
  }) => {
    setPrefsSaving(true);
    setPrefsMsg(null);
    try {
      const res = await fetch("/api/profile/preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPrefsMsg(d.error || (isZh ? "保存失败" : "Failed to save"));
      } else {
        setPrefsMsg(isZh ? "已保存并同步到公开 CV" : "Saved to your public CV");
        setTimeout(() => setPrefsMsg(null), 2400);
      }
    } finally {
      setPrefsSaving(false);
    }
  };

  const handleOpenDashboardAgent = () => {
    const activeProds = profile.products
      .filter((p) => !p.hidden)
      .slice(0, 3)
      .map((p) => `${p.name}${p.url ? ` (${p.url})` : ""} · $${p.mrr || 0}/mo`)
      .join("；");
    const prompt = isZh
      ? `请结合我当前在 indiehackers.cv 的真实项目（总 MRR $${profile.totalMrr || 0}/mo，产品：${activeProds || "刚起步未填产品"}），诊断我现在最大的转化卡点，并给我本周 3 个最具体可执行的获客动作。`
      : `Based on my indiehackers.cv profile (Total MRR $${profile.totalMrr || 0}/mo, Products: ${activeProds || "early MVP"}), diagnose my biggest conversion bottleneck and give me 3 concrete acquisition actions for this week.`;
    window.dispatchEvent(
      new CustomEvent("ihcv:open-agent", { detail: { prompt, wide: true } })
    );
  };

  const handleSaveWaitlistSettings = async (
    nextEnabled: boolean,
    nextHeadline: string
  ) => {
    setWaitlistSaving(true);
    try {
      await fetch("/api/waitlist", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          waitlistEnabled: nextEnabled,
          waitlistHeadline: nextHeadline,
        }),
      });
    } finally {
      setWaitlistSaving(false);
    }
  };

  const handleExportWaitlistCsv = () => {
    const rows = [
      ["Email", "Product", "JoinedAt"],
      ...waitlistEntries.map((e) => [
        e.email,
        e.productName || "",
        e.createdAt,
      ]),
    ];
    const csv = rows
      .map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${profile.username}-waitlist.csv`;
    a.click();
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LOCAL_PROFILES_KEY);
      if (raw) {
        const map = JSON.parse(raw) as Record<string, MakerProfile>;
        const targetKey = claimParam || Object.keys(map)[0];
        if (targetKey && map[targetKey]) {
          setProfile(map[targetKey]);
          setStackInput(map[targetKey].techStack.join(", "));
          setGithubInput(map[targetKey].githubHandle || "");
        } else if (claimParam) {
          const fresh = createDefaultProfile(claimParam);
          setProfile(fresh);
          setStackInput(fresh.techStack.join(", "));
          setGithubInput(fresh.githubHandle || "");
        }
      }
    } catch {
      // ignore
    }
  }, [claimParam]);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      setAuthChecked(true);
      return;
    }
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) {
        setUserEmail(null);
        setAuthChecked(true);
        return;
      }
      setUserEmail(data.user.email || data.user.id);
      setAuthChecked(true);
      // Load existing cloud profile + products if present
      const { data: row } = await supabase
        .from("profiles")
        .select("*, products(*)")
        .eq("user_id", data.user.id)
        .maybeSingle();

      if (row) {
        const cloudProducts: MakerProduct[] = Array.isArray(row.products)
          ? row.products.map((p: Record<string, unknown>) => ({
              id: String(p.id || `prod-${Math.random()}`),
              name: String(p.name || "Product"),
              tagline: {
                en: String(p.tagline_en || ""),
                zh: String(p.tagline_zh || p.tagline_en || ""),
              },
              url: p.url ? String(p.url) : undefined,
              sortOrder: Number(p.sort_order ?? 0),
              hidden: Boolean(p.hidden),
              icon: String(p.icon || "🚀"),
              accentColor: String(p.accent_color || "#10B981"),
              status: (p.status as ProductStatus) || "active",
              mrr: Number(p.mrr || 0),
              exitPrice: p.exit_price ? String(p.exit_price) : undefined,
              forSale: Boolean(p.for_sale),
              askingPrice: p.asking_price ? String(p.asking_price) : undefined,
              slug: p.slug ? String(p.slug) : undefined,
              profitMargin:
                p.profit_margin !== null && p.profit_margin !== undefined
                  ? Number(p.profit_margin)
                  : undefined,
              monthlyVisitors:
                p.monthly_visitors !== null && p.monthly_visitors !== undefined
                  ? Number(p.monthly_visitors)
                  : undefined,
              refundRate:
                p.refund_rate !== null && p.refund_rate !== undefined
                  ? Number(p.refund_rate)
                  : undefined,
              newSubs30d:
                p.new_subs_30d !== null && p.new_subs_30d !== undefined
                  ? Number(p.new_subs_30d)
                  : undefined,
              handoverNotes: p.handover_notes
                ? String(p.handover_notes)
                : undefined,
              saleVerified: Boolean(p.sale_verified),
              users: p.users_label ? String(p.users_label) : undefined,
              launchedYear: Number(p.launched_year || new Date().getFullYear()),
              techStack: Array.isArray(p.tech_stack)
                ? (p.tech_stack as string[])
                : [],
              lesson:
                p.lesson_en || p.lesson_zh
                  ? {
                      en: String(p.lesson_en || p.lesson_zh || ""),
                      zh: String(p.lesson_zh || p.lesson_en || ""),
                    }
                  : undefined,
            }))
          : [];

        const mrr = Number(row.total_mrr || 0);
        const loaded: MakerProfile = {
          ...createDefaultProfile(String(row.username || "maker")),
          username: String(row.username || "maker"),
          name: String(row.name || "Maker"),
          avatarUrl: row.avatar_url ? String(row.avatar_url) : undefined,
          location: String(row.location || "Remote"),
          tagline: {
            en: String(row.tagline_en || ""),
            zh: String(row.tagline_zh || row.tagline_en || ""),
          },
          bio: {
            en: String(row.bio_en || ""),
            zh: String(row.bio_zh || row.bio_en || ""),
          },
          status: (row.status as AvailabilityStatus) || "building",
          theme: (row.theme as ProfileTheme) || "terminal",
          revenueSource:
            (row.revenue_source as MakerProfile["revenueSource"]) ||
            "public_reported",
          totalMrr: mrr,
          xHandle: row.x_handle ? String(row.x_handle) : undefined,
          githubHandle: row.github_handle
            ? String(row.github_handle)
            : undefined,
          website: row.website ? String(row.website) : undefined,
          customDomain: row.custom_domain
            ? String(row.custom_domain)
            : undefined,
          hideBranding: Boolean(row.hide_branding),
          plan: (row.plan as "free" | "pro" | "lifetime") || "free",
          telegramChatId: row.telegram_chat_id
            ? String(row.telegram_chat_id)
            : undefined,
          weeklyDigestEnabled: Boolean(row.weekly_digest_enabled),
          githubStats: {
            contributionsLastYear: Number(row.github_contributions || 420),
            publicRepos: Number(row.github_repos || 12),
            totalStars: Number(row.github_stars || 85),
            heatmap: generateHeatmap(
              String(row.username || "maker").length * 37 + 7,
              0.72
            ),
          },
          techStack: Array.isArray(row.tech_stack)
            ? (row.tech_stack as string[])
            : ["Next.js", "TypeScript"],
          products: [...cloudProducts]
            .sort(
              (a, b) =>
                ((a as MakerProduct & { sortOrder?: number }).sortOrder ?? 0) -
                ((b as MakerProduct & { sortOrder?: number }).sortOrder ?? 0)
            )
            .map((p) => {
              const { sortOrder: _omit, ...rest } = p as MakerProduct & {
                sortOrder?: number;
              };
              void _omit;
              return rest as MakerProduct;
            }),
          milestones: Array.isArray(row.milestones)
            ? (row.milestones as MakerProfile["milestones"])
            : [],
        };
        setProfile(loaded);
        setSavedSnapshot(JSON.stringify(loaded));
        setStackInput(loaded.techStack.join(", "));
        setGithubInput(loaded.githubHandle || "");
        setImportGithubHandle(loaded.githubHandle || "");
      } else {
        // Auto-prefill brand-new users from Google / GitHub OAuth metadata
        const meta = (data.user.user_metadata || {}) as Record<string, unknown>;
        const metaName =
          (meta.full_name as string) ||
          (meta.name as string) ||
          (meta.user_name as string) ||
          (data.user.email ? data.user.email.split("@")[0] : "");
        const metaGh = (meta.user_name as string) || (meta.preferred_username as string) || "";
        const metaAvatar = (meta.avatar_url as string) || (meta.picture as string) || "";
        const suggestedHandle = slugifyUsername(claimParam || metaGh || metaName);

        setProfile((prev) => ({
          ...prev,
          username:
            prev.username === "alex" && suggestedHandle
              ? suggestedHandle
              : prev.username,
          name: prev.name === "Alex" && metaName ? metaName : prev.name,
          avatarUrl: prev.avatarUrl || metaAvatar || undefined,
          xHandle: prev.xHandle === "alex" ? "" : prev.xHandle,
          githubHandle:
            prev.githubHandle === "alex" ? metaGh || "" : prev.githubHandle,
          totalMrr: prev.username === "alex" ? 0 : prev.totalMrr,
          products:
            prev.products.length === 1 &&
            prev.products[0].name === "My First Micro-SaaS"
              ? []
              : prev.products,
        }));
        if (metaGh) {
          setGithubInput(metaGh);
          setImportGithubHandle(metaGh);
        }
      }
    });
  }, [claimParam, authReloadKey]);

  // Check admin status for restricted Curator & Submissions review tab
  useEffect(() => {
    if (!userEmail) {
      setIsAdmin(false);
      return;
    }
    let active = true;
    fetch("/api/admin/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active) setIsAdmin(Boolean(data?.isAdmin));
      })
      .catch(() => {
        if (active) setIsAdmin(false);
      });
    return () => {
      active = false;
    };
  }, [userEmail]);

  // Load business inquiries when signed in
  useEffect(() => {
    if (!userEmail) {
      setInquiries([]);
      return;
    }
    let active = true;
    setInquiriesLoading(true);
    fetch("/api/inquiries")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.inquiries)) {
          setInquiries(data.inquiries as InquiryRecord[]);
        }
      })
      .catch(() => {
        // ignore
      })
      .finally(() => {
        if (active) setInquiriesLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userEmail, activeTab]);

  // Load claim token & check if username is a curated Hall-of-Fame profile
  useEffect(() => {
    const targetUsername = claimParam || profile.username;
    if (!targetUsername) return;
    let active = true;
    fetch(`/api/claim/verify?username=${encodeURIComponent(targetUsername)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setClaimInfo({
          token: data.token,
          isCurated: Boolean(data.isCurated),
          curatedName: data.curatedName ?? null,
          metaTag: data.metaTag,
          bioSnippet: data.bioSnippet,
        });
        if (data.curatedWebsite && !claimTargetUrl) {
          setClaimTargetUrl(data.curatedWebsite);
        }
        if (data.curatedGithub && !claimGithub) {
          setClaimGithub(data.curatedGithub);
        }
        if (claimParam && data.isCurated) {
          setActiveTab("verify");
        }
      })
      .catch(() => {
        // ignore
      });
    return () => {
      active = false;
    };
  }, [claimParam, profile.username]);

  // Load analytics when Analytics tab is opened
  useEffect(() => {
    if (activeTab !== "analytics") return;
    const uname = profile.username || "alex";
    let active = true;
    setAnalyticsLoading(true);
    fetch(`/api/analytics/${encodeURIComponent(uname)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        if (data?.configured && data.summary) {
          setAnalytics(data.summary);
        } else {
          setAnalytics(getLocalAnalyticsSummary(uname));
        }
      })
      .catch(() => {
        if (active) setAnalytics(getLocalAnalyticsSummary(uname));
      })
      .finally(() => {
        if (active) setAnalyticsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeTab, profile.username]);

  const handleVerifyClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setClaimLoading(true);
    setClaimMsg(null);
    try {
      const res = await fetch("/api/claim/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: claimParam || profile.username,
          method: claimMethod,
          targetUrl: claimTargetUrl || undefined,
          githubHandle: claimGithub || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setClaimMsg({
          type: "err",
          text: data.error || "Verification check failed.",
        });
      } else if (data.verified) {
        setProfile((prev) => ({ ...prev, isClaimed: true }));
        setClaimMsg({ type: "ok", text: data.message });
      } else {
        setClaimMsg({ type: "err", text: data.message });
      }
    } catch {
      setClaimMsg({
        type: "err",
        text: "Network error checking claim ownership.",
      });
    } finally {
      setClaimLoading(false);
    }
  };

  const isDirty = useMemo(
    () => savedSnapshot !== null && JSON.stringify(profile) !== savedSnapshot,
    [profile, savedSnapshot]
  );

  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  const ogCardUrl = useMemo(() => {
    const params = new URLSearchParams({
      name: profile.name,
      mrr: String(profile.totalMrr),
      commits: String(profile.githubStats.contributionsLastYear),
      tagline: profile.tagline.en,
      verified: String(profile.revenueSource !== "public_reported"),
      products: profile.products
        .filter((p) => !p.hidden)
        .slice(0, 4)
        .map((p) => p.name)
        .join(","),
    });
    return `/api/og/${encodeURIComponent(profile.username || "maker")}?${params.toString()}`;
  }, [profile]);

  const handleAiPolish = async () => {
    setAiPolishing(true);
    setAiNotice(null);
    try {
      const draft =
        profile.bio.zh ||
        profile.bio.en ||
        profile.tagline.zh ||
        profile.tagline.en;
      const res = await fetch("/api/ai/polish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: profile.name,
          draft,
          products: profile.products.map((p) => p.name),
          mrr: profile.totalMrr,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiNotice(data.error || "AI polish failed.");
      } else {
        setProfile((prev) => ({
          ...prev,
          tagline: { en: data.taglineEn, zh: data.taglineZh },
          bio: { en: data.bioEn, zh: data.bioZh },
        }));
        setAiNotice("✨ DeepSeek AI 已为你润色中英双语 Tagline 与 Bio！");
      }
    } catch {
      setAiNotice("Network error calling AI polish.");
    } finally {
      setAiPolishing(false);
    }
  };

  const handleSave = async () => {
    if (
      handleStatus === "taken" ||
      handleStatus === "reserved" ||
      handleStatus === "invalid" ||
      handleStatus === "curated"
    ) {
      setActiveTab("profile");
      setSaveMsg({
        type: "err",
        text: isZh
          ? `短链 /${profile.username} 不可用，请在「资料」里换一个再保存。`
          : `Handle /${profile.username} is unavailable — pick another in Profile.`,
      });
      return;
    }
    const cleanUsername = slugifyUsername(profile.username) || "maker";
    const parsedStack = stackInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const activeMrrSum = profile.products
      .filter((p) => p.status === "active" && !p.hidden)
      .reduce((acc, p) => acc + (Number(p.mrr) || 0), 0);

    const nextMrr =
      profile.revenueSource !== "public_reported"
        ? profile.totalMrr
        : activeMrrSum;

    const updated: MakerProfile = {
      ...profile,
      username: cleanUsername,
      avatarInitials:
        profile.name
          .split(" ")
          .map((p) => p[0])
          .join("")
          .toUpperCase()
          .slice(0, 2) || "IH",
      techStack: parsedStack,
      theme: isPro ? profile.theme : "minimal",
      tagline: {
        en: profile.tagline.en.trim() || profile.tagline.zh.trim(),
        zh: profile.tagline.zh.trim() || profile.tagline.en.trim(),
      },
      bio: {
        en: profile.bio.en.trim() || profile.bio.zh.trim(),
        zh: profile.bio.zh.trim() || profile.bio.en.trim(),
      },
      totalMrr: nextMrr,
      mrrHistory: [
        ...profile.mrrHistory.filter((h) => h.month !== "Now").slice(-5),
        { month: "Now", mrr: nextMrr },
      ],
    };

    if (savingProfileRef.current) return;
    savingProfileRef.current = true;
    setProfile(updated);

    try {
      const raw = localStorage.getItem(LOCAL_PROFILES_KEY);
      const map = raw
        ? (JSON.parse(raw) as Record<string, MakerProfile>)
        : {};
      map[cleanUsername] = updated;
      localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(map));
    } catch {
      // ignore
    }

    setSaveMsg(null);
    const supabase = createClient();
    if (supabase) {
      const { data: userData } = await supabase.auth.getUser();
      if (userData.user) {
        const { data: savedRow, error: profileErr } = await supabase
          .from("profiles")
          .upsert(
            {
              user_id: userData.user.id,
              username: updated.username,
              name: updated.name,
              avatar_url: updated.avatarUrl || null,
              location: updated.location,
              tagline_en: updated.tagline.en,
              tagline_zh: updated.tagline.zh,
              bio_en: updated.bio.en,
              bio_zh: updated.bio.zh,
              status: updated.status,
              theme: updated.theme,
              revenue_source: updated.revenueSource,
              total_mrr: updated.totalMrr,
              x_handle: updated.xHandle || null,
              github_handle: updated.githubHandle || null,
              website: updated.website || null,
              custom_domain: isPro ? updated.customDomain || null : null,
              hide_branding: isPro ? Boolean(updated.hideBranding) : false,
              telegram_chat_id: isPro ? updated.telegramChatId || null : null,
              weekly_digest_enabled: isPro
                ? Boolean(updated.weeklyDigestEnabled)
                : false,
              github_contributions: updated.githubStats.contributionsLastYear,
              github_repos: updated.githubStats.publicRepos,
              github_stars: updated.githubStats.totalStars,
              tech_stack: updated.techStack,
              milestones: updated.milestones,
            },
            { onConflict: "user_id" }
          )
          .select("id")
          .single();

        if (profileErr || !savedRow) {
          setSaveMsg({
            type: "err",
            text:
              profileErr?.message?.includes("unique")
                ? isZh
                  ? `短链 /${updated.username} 已被占用，请换一个用户名。`
                  : `Handle /${updated.username} is already taken. Try another.`
                : profileErr?.message || "Failed to sync to cloud.",
          });
        } else {
          // Non-destructive product sync: preserve existing UUIDs, featured_sale, featured_until & revenue_history
          const UUID_RE =
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
          const { data: existingRows } = await supabase
            .from("products")
            .select("id")
            .eq("profile_id", savedRow.id);
          const existingIdSet = new Set(
            (existingRows || []).map((r: { id: string }) => r.id)
          );

          const toRow = (p: MakerProduct, idx: number, includeId: boolean) => ({
            ...(includeId ? { id: p.id } : {}),
            profile_id: savedRow.id,
            name: p.name,
            tagline_en: p.tagline.en,
            tagline_zh: p.tagline.zh || p.tagline.en,
            url: p.url || null,
            icon: p.icon || "🚀",
            accent_color: p.accentColor || "#10B981",
            status: p.status,
            mrr: Number(p.mrr) || 0,
            exit_price: p.exitPrice || null,
            for_sale: Boolean(p.forSale),
            asking_price: p.askingPrice || null,
            slug: p.slug || slugifyUsername(p.name) || null,
            profit_margin:
              typeof p.profitMargin === "number" ? p.profitMargin : null,
            monthly_visitors:
              typeof p.monthlyVisitors === "number"
                ? p.monthlyVisitors
                : null,
            refund_rate:
              typeof p.refundRate === "number" ? p.refundRate : null,
            new_subs_30d:
              typeof p.newSubs30d === "number" ? p.newSubs30d : null,
            handover_notes: p.handoverNotes || null,
            sale_verified: Boolean(
              p.saleVerified || updated.revenueSource !== "public_reported"
            ),
            users_label: p.users || null,
            launched_year: p.launchedYear || new Date().getFullYear(),
            tech_stack: p.techStack || [],
            lesson_en: p.lesson?.en || null,
            lesson_zh: p.lesson?.zh || p.lesson?.en || null,
            hidden: Boolean(p.hidden),
            sort_order: idx,
          });

          const existingProductsToUpsert = updated.products
            .map((p, idx) => ({ p, idx }))
            .filter(({ p }) => UUID_RE.test(p.id) && existingIdSet.has(p.id));
          const newProductsToInsert = updated.products
            .map((p, idx) => ({ p, idx }))
            .filter(({ p }) => !(UUID_RE.test(p.id) && existingIdSet.has(p.id)));

          const keptIds = new Set(existingProductsToUpsert.map(({ p }) => p.id));
          let productsErr: { message: string } | null = null;

          if (existingProductsToUpsert.length > 0) {
            const upsertRows = existingProductsToUpsert.map(({ p, idx }) =>
              toRow(p, idx, true)
            );
            const resUpsert = await supabase
              .from("products")
              .upsert(upsertRows, { onConflict: "id" });
            productsErr = resUpsert.error;
          }

          if (!productsErr && newProductsToInsert.length > 0) {
            const insertRows = newProductsToInsert.map(({ p, idx }) =>
              toRow(p, idx, false)
            );
            const resInsert = await supabase
              .from("products")
              .insert(insertRows)
              .select("id");
            productsErr = resInsert.error;
            if (!productsErr && Array.isArray(resInsert.data)) {
              resInsert.data.forEach((row: { id: string }, i: number) => {
                const target = newProductsToInsert[i];
                if (target && row.id) {
                  target.p.id = row.id;
                  keptIds.add(row.id);
                }
              });
            }
          }

          if (productsErr) {
            savingProfileRef.current = false;
            setSaveMsg({
              type: "err",
              text: isZh
                ? `产品保存失败（已保留原有产品，未丢失数据）：${productsErr.message}`
                : `Failed to save products (existing products preserved): ${productsErr.message}`,
            });
            return;
          }

          // Only delete products explicitly removed by the user AFTER writes succeed
          const idsToDelete = Array.from(existingIdSet).filter(
            (id) => !keptIds.has(id)
          );
          if (idsToDelete.length > 0) {
            await supabase
              .from("products")
              .delete()
              .eq("profile_id", savedRow.id)
              .in("id", idsToDelete);
          }

          const syncedProfile: MakerProfile = {
            ...updated,
            products: updated.products.map((p) => ({ ...p })),
          };
          void handleSaveProfilePreferences({
            linkedinHandle: (updated.linkedinHandle || "").trim(),
            producthuntHandle: (updated.producthuntHandle || "").trim(),
            appstoreUrl: (updated.appstoreUrl || "").trim(),
            jikeUrl: (updated.jikeUrl || "").trim(),
            xiaohongshuUrl: (updated.xiaohongshuUrl || "").trim(),
            youtubeUrl: (updated.youtubeUrl || "").trim(),
            activePlatforms,
          });
          setProfile(syncedProfile);
          setSavedSnapshot(JSON.stringify(syncedProfile));
          savingProfileRef.current = false;
          setSaveMsg({
            type: "ok",
            text: isZh
              ? privateMode
                ? "已保存到云端（当前为仅自己可见私密模式）"
                : `已保存到云端！你的名片 indiehackers.cv/${updated.username} 已实时更新`
              : privateMode
                ? "Saved to cloud (Private Mode active)."
                : `Saved to cloud! Live at indiehackers.cv/${updated.username}`,
          });
        }
      } else {
        setSaveMsg({
          type: "ok",
          text: isZh
            ? "已暂存到本地浏览器，请登录后永久发布到全网公开访问。"
            : "Saved locally. Sign in to publish your CV publicly to the cloud.",
        });
        setAuthModalOpen(true);
      }
    }

    savingProfileRef.current = false;
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void handleSave();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const handleSignOut = async () => {
    const supabase = createClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    setUserEmail(null);
  };

  const handleImportGithub = async () => {
    const handle = (importGithubHandle || profile.githubHandle || "")
      .trim()
      .replace(/^@/, "");
    if (!handle) return;
    setImportingGithub(true);
    setImportMsg(null);
    try {
      const res = await fetch(
        `/api/import/github?username=${encodeURIComponent(handle)}`
      );
      const data = await res.json();
      if (!res.ok || !data.imported) {
        setImportMsg({
          type: "err",
          text: data.error || "GitHub import failed.",
        });
      } else {
        const imp = data.imported;
        // Fresh/demo profile → take everything from GitHub.
        // Published profile → never wipe the maker's own copy, products or milestones.
        const isFresh = savedSnapshot === null;
        setProfile((prev) => {
          const impProducts: MakerProduct[] = Array.isArray(imp.products)
            ? imp.products
            : [];
          const appendedProducts = impProducts.filter(
            (p) => findExistingProductIdx(prev.products, p) < 0
          );
          return {
            ...prev,
            username: prev.username === "alex" ? imp.username : prev.username,
            name: isFresh ? imp.name || prev.name : prev.name || imp.name,
            avatarUrl: imp.avatarUrl || prev.avatarUrl,
            location: isFresh ? imp.location || prev.location : prev.location || imp.location,
            tagline: isFresh || !prev.tagline.en ? imp.tagline || prev.tagline : prev.tagline,
            bio: isFresh || !prev.bio.en ? imp.bio || prev.bio : prev.bio,
            githubHandle: imp.githubHandle || prev.githubHandle,
            xHandle:
              isFresh || prev.xHandle === "alex"
                ? imp.xHandle || ""
                : prev.xHandle || imp.xHandle,
            website: prev.website || imp.website,
            totalMrr: isFresh ? 0 : prev.totalMrr,
            techStack:
              Array.isArray(imp.techStack) && imp.techStack.length > 0
                ? isFresh
                  ? imp.techStack
                  : Array.from(new Set([...prev.techStack, ...imp.techStack]))
                : prev.techStack,
            githubStats: {
              ...prev.githubStats,
              ...imp.githubStats,
            },
            products: isFresh
              ? impProducts.length > 0
                ? impProducts
                : prev.products
              : [...prev.products, ...appendedProducts],
            milestones:
              isFresh && Array.isArray(imp.milestones) && imp.milestones.length > 0
                ? imp.milestones
                : prev.milestones,
          };
        });
        if (Array.isArray(imp.techStack)) {
          setStackInput(imp.techStack.join(", "));
        }
        const resolvedGh = imp.githubHandle || handle;
        setGithubInput(resolvedGh);

        // Also sync real 26-week heatmap & streak in the same click
        let syncedContribs: number | null = null;
        let syncedStreak = 0;
        let syncedStars: number = imp.githubStats?.totalStars ?? 0;
        try {
          const vRes = await fetch(
            `/api/verify/github?username=${encodeURIComponent(resolvedGh)}`
          );
          if (vRes.ok) {
            const vData = await vRes.json();
            syncedContribs = Number(vData.estimatedContributions || 0);
            syncedStreak = Number(vData.streakStats?.currentStreak || 0);
            if (typeof vData.totalStars === "number") syncedStars = vData.totalStars;
            setProfile((prev) => ({
              ...prev,
              githubStats: {
                ...prev.githubStats,
                publicRepos: vData.publicRepos ?? prev.githubStats.publicRepos,
                totalStars: vData.totalStars ?? prev.githubStats.totalStars,
                contributionsLastYear:
                  vData.estimatedContributions ??
                  prev.githubStats.contributionsLastYear,
                currentStreak:
                  vData.streakStats?.currentStreak ??
                  prev.githubStats.currentStreak,
                longestStreak:
                  vData.streakStats?.longestStreak ??
                  prev.githubStats.longestStreak,
                activeDays:
                  vData.streakStats?.activeDays ?? prev.githubStats.activeDays,
              },
            }));
            setGithubPreviewVer((v) => v + 1);
          }
        } catch {
          // non-blocking
        }

        const heatmapPart =
          syncedContribs !== null
            ? isZh
              ? `，并同步 26 周热力图（近一年 ${syncedContribs.toLocaleString("en-US")} 次提交${syncedStreak > 0 ? ` · 连更 ${syncedStreak} 天` : ""}）`
              : ` + synced 26w heatmap (${syncedContribs.toLocaleString("en-US")} contribs/yr${syncedStreak > 0 ? ` · ${syncedStreak}d streak` : ""})`
            : "";

        setImportMsg({
          type: "ok",
          text: isZh
            ? `已从 GitHub (@${resolvedGh}) 导入头像、简介、${imp.products?.length ?? 0} 个代表项目及 ${syncedStars} 颗 Star${heatmapPart}！点击右上角「保存」即可上线。`
            : `Imported avatar, bio, ${imp.products?.length ?? 0} top repos, and ${syncedStars} stars from @${resolvedGh}${heatmapPart}! Click Save to go live.`,
        });
      }
    } catch {
      setImportMsg({
        type: "err",
        text: isZh ? "连接 GitHub 失败，请稍后重试。" : "Network error contacting GitHub.",
      });
    } finally {
      setImportingGithub(false);
    }
  };

  const handleUpdateInquiryStatus = async (
    id: string,
    status: "new" | "replied" | "archived"
  ) => {
    setInquiries((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status } : item))
    );
    await fetch("/api/inquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    }).catch(() => {});
  };

  const addMilestone = () => {
    setProfile((prev) => ({
      ...prev,
      milestones: [
        ...prev.milestones,
        {
          year: String(new Date().getFullYear()),
          title: {
            en: "Shipped a new milestone",
            zh: "达成一个新的产品里程碑",
          },
          metric: "$1k MRR",
        },
      ],
    }));
  };

  const updateMilestone = (
    idx: number,
    patch: { year?: string; metric?: string; en?: string; zh?: string }
  ) => {
    setProfile((prev) => ({
      ...prev,
      milestones: prev.milestones.map((m, i) =>
        i === idx
          ? {
              year: patch.year ?? m.year,
              metric: patch.metric ?? m.metric,
              title: {
                en: patch.en ?? m.title.en,
                zh: patch.zh ?? m.title.zh,
              },
            }
          : m
      ),
    }));
  };

  const removeMilestone = (idx: number) => {
    setProfile((prev) => ({
      ...prev,
      milestones: prev.milestones.filter((_, i) => i !== idx),
    }));
  };

  const handleVerifyStripe = async (e: React.FormEvent) => {
    e.preventDefault();
    setStripeLoading(true);
    setStripeMsg(null);
    const endpointMap = {
      stripe: "/api/verify/stripe",
      lemonsqueezy: "/api/verify/lemonsqueezy",
      polar: "/api/verify/polar",
      paddle: "/api/verify/paddle",
      revenuecat: "/api/verify/revenuecat",
      creem: "/api/verify/creem",
    } as const;
    const sourceMap = {
      stripe: "stripe_verified",
      lemonsqueezy: "lemonsqueezy_verified",
      polar: "polar_verified",
      paddle: "paddle_verified",
      revenuecat: "revenuecat_verified",
      creem: "creem_verified",
    } as const;
    const labelMap = {
      stripe: "Stripe",
      lemonsqueezy: "Lemon Squeezy",
      polar: "Polar.sh",
      paddle: "Paddle",
      revenuecat: "RevenueCat",
      creem: "Creem.io",
    } as const;
    try {
      const res = await fetch(endpointMap[stripeProvider], {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: stripeKey,
          ...(stripeProvider === "stripe"
            ? { saveForAutoSync: isPro && saveStripeAutoSync }
            : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStripeMsg({
          type: "err",
          text: data.error || "Verification failed.",
        });
      } else {
        setProfile((prev) => ({
          ...prev,
          revenueSource: sourceMap[stripeProvider],
          totalMrr: data.mrr,
          ...(Array.isArray(data.mrrHistory) && data.mrrHistory.length > 0
            ? { mrrHistory: data.mrrHistory, mrrHistoryIsReal: true }
            : {}),
          ...(data.verifiedAt ? { verifiedAt: data.verifiedAt } : {}),
        }));
        setStripeMsg({
          type: "ok",
          text: `${labelMap[stripeProvider]} verified! Active MRR: ${formatMrr(data.mrr)}/mo across ${data.activeSubscriptions} active subscriptions.${data.hasInvoiceHistory ? " Real 6-month billing curve synced." : ""}${data.autoSyncSaved ? " Encrypted auto-sync enabled for Friday Digest." : ""}`,
        });
      }
    } catch {
      setStripeMsg({ type: "err", text: "Network error verifying revenue." });
    } finally {
      setStripeLoading(false);
    }
  };

  const milestoneCardUrl = useMemo(() => {
    const params = new URLSearchParams({
      type: milestoneType,
      username: profile.username || "maker",
      name: profile.name || "Maker",
      metric: milestoneMetric,
      headline: milestoneHeadline,
      subtext: milestoneSubtext,
    });
    return `/api/og/milestone?${params.toString()}`;
  }, [
    milestoneType,
    profile.username,
    profile.name,
    milestoneMetric,
    milestoneHeadline,
    milestoneSubtext,
  ]);

  const handleGenerateMilestonePosts = async () => {
    setGeneratingPosts(true);
    try {
      const res = await fetch("/api/ai/milestone-post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: milestoneType,
          name: profile.name || "Maker",
          username: profile.username || "maker",
          metric: milestoneMetric,
          headline: milestoneHeadline,
          subtext: milestoneSubtext,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setGeneratedPosts(data);
      }
    } catch {
      // ignore
    } finally {
      setGeneratingPosts(false);
    }
  };

  const handleSyncGithub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!githubInput.trim()) return;
    setGithubLoading(true);
    setGithubMsg(null);
    try {
      const res = await fetch(
        `/api/verify/github?username=${encodeURIComponent(githubInput.trim())}`
      );
      const data = await res.json();
      if (!res.ok) {
        setGithubMsg({
          type: "err",
          text: data.error || "GitHub sync failed.",
        });
      } else {
        setProfile((prev) => ({
          ...prev,
          githubHandle: data.username,
          githubStats: {
            ...prev.githubStats,
            publicRepos: data.publicRepos,
            totalStars: data.totalStars,
            contributionsLastYear: data.estimatedContributions,
            currentStreak: data.streakStats?.currentStreak ?? prev.githubStats.currentStreak,
            longestStreak: data.streakStats?.longestStreak ?? prev.githubStats.longestStreak,
            activeDays: data.streakStats?.activeDays ?? prev.githubStats.activeDays,
          },
        }));
        setGithubPreviewVer((v) => v + 1);
        const streakPart =
          data.streakStats?.currentStreak > 0
            ? isZh
              ? ` · 🔥 连更 ${data.streakStats.currentStreak} 天`
              : ` · 🔥 ${data.streakStats.currentStreak}d streak`
            : "";
        setGithubMsg({
          type: "ok",
          text: isZh
            ? `已同步并实时生效：@${data.username} · 近一年 ${Number(data.estimatedContributions || 0).toLocaleString("en-US")} 次提交${streakPart} · ${data.publicRepos} 仓库 · ${data.totalStars} Stars`
            : `Synced & live: @${data.username} · ${Number(data.estimatedContributions || 0).toLocaleString("en-US")} contribs (1y)${streakPart} · ${data.publicRepos} repos · ${data.totalStars} stars`,
        });
      }
    } catch {
      setGithubMsg({ type: "err", text: "Network error syncing GitHub." });
    } finally {
      setGithubLoading(false);
    }
  };

  const normProductUrl = (u?: string) =>
    (u || "").trim().toLowerCase().replace(/\/+$/, "");
  const isImgIcon = (v?: string) => /^https?:\/\/|^\//.test(v || "");

  const findExistingProductIdx = (list: MakerProduct[], item: MakerProduct) =>
    list.findIndex(
      (p) =>
        p.id === item.id ||
        (Boolean(item.url) && normProductUrl(p.url) === normProductUrl(item.url)) ||
        p.name.trim().toLowerCase() === item.name.trim().toLowerCase()
    );

  /** Merge imported products: prepend new ones, backfill real icons on existing ones. */
  const mergeImportedProducts = (incoming: MakerProduct[]) => {
    const next = [...profile.products];
    const toPrepend: MakerProduct[] = [];
    let added = 0;
    let refreshed = 0;
    for (const item of incoming) {
      const idx = findExistingProductIdx(next, item);
      if (idx >= 0) {
        const cur = next[idx];
        if (!isImgIcon(cur.icon) && isImgIcon(item.icon)) {
          next[idx] = { ...cur, icon: item.icon, users: cur.users || item.users };
          refreshed += 1;
        }
      } else {
        toPrepend.push(item);
        added += 1;
      }
    }
    setProfile((prev) => ({ ...prev, products: [...toPrepend, ...next] }));
    return { added, refreshed };
  };

  const handleImportProductUrl = async (urlOverride?: string) => {
    const raw = (urlOverride ?? importProductUrl).trim();
    if (!raw) return;
    setImportingProduct(true);
    setImportProductMsg(null);
    setPendingImport(null);
    try {
      const res = await fetch("/api/import/product", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: raw }),
      });
      const data = await res.json();
      const incoming: MakerProduct[] = Array.isArray(data.products)
        ? (data.products as MakerProduct[])
        : data.product
          ? [data.product as MakerProduct]
          : [];

      if (!res.ok || incoming.length === 0) {
        setImportProductMsg({
          type: "err",
          text:
            data.error ||
            (isZh
              ? "解析该链接失败，请确认已上线并检查 URL。"
              : "Could not parse product URL."),
        });
        return;
      }

      if (!urlOverride) setImportProductUrl("");

      // Developer batch: let the maker pick which live apps to add first
      if (data.source === "appstore_developer" && incoming.length > 1) {
        setPendingImport({
          products: incoming,
          selected: incoming
            .filter((p) => findExistingProductIdx(profile.products, p) < 0)
            .map((p) => p.id),
          artistName: data.artistName,
        });
        if (urlOverride) setActiveTab("products");
        return;
      }

      const { added, refreshed } = mergeImportedProducts(incoming);
      const devHint = data.developerUrl
        ? isZh
          ? `（提示：粘贴开发者主页 ${data.developerUrl} 可批量导入全部已上架 App）`
          : ` (Tip: paste ${data.developerUrl} to batch-import all live apps)`
        : "";
      setImportProductMsg({
        type: "ok",
        text:
          added > 0
            ? isZh
              ? `已导入「${incoming[0].name}」！点击右上角「保存并发布」即可上线。${devHint}`
              : `Imported "${incoming[0].name}"! Click Save & Publish to go live.${devHint}`
            : refreshed > 0
              ? isZh
                ? `「${incoming[0].name}」已在列表中，已为其补全真实图标。`
                : `"${incoming[0].name}" already exists — refreshed its icon.`
              : isZh
                ? `「${incoming[0].name}」已在列表中，无需重复添加。`
                : `"${incoming[0].name}" is already in your list.`,
      });
    } catch {
      setImportProductMsg({
        type: "err",
        text: isZh ? "网络异常，解析失败。" : "Network error importing product.",
      });
    } finally {
      setImportingProduct(false);
    }
  };

  const confirmPendingImport = () => {
    if (!pendingImport) return;
    const chosen = pendingImport.products.filter((p) =>
      pendingImport.selected.includes(p.id)
    );
    const { added, refreshed } = mergeImportedProducts(chosen);
    setPendingImport(null);
    setImportProductMsg({
      type: "ok",
      text: isZh
        ? `已添加 ${added} 款 App${refreshed > 0 ? `，补全 ${refreshed} 款图标` : ""}。点击右上角「保存并发布」即可上线。`
        : `Added ${added} apps${refreshed > 0 ? `, refreshed ${refreshed} icons` : ""}. Click Save & Publish to go live.`,
    });
  };

  const moveProduct = (id: string, dir: -1 | 1) => {
    setProfile((prev) => {
      const idx = prev.products.findIndex((p) => p.id === id);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= prev.products.length) return prev;
      const next = [...prev.products];
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...prev, products: next };
    });
  };

  const addProduct = () => {
    const newProd: MakerProduct = {
      id: `prod-${Date.now()}`,
      name: "New Product",
      tagline: { en: "What problem does it solve?", zh: "它解决了什么痛点？" },
      url: "https://",
      icon: "✨",
      accentColor: "#10B981",
      status: "active",
      mrr: 0,
      launchedYear: new Date().getFullYear(),
      techStack: ["Next.js"],
    };
    setProfile((prev) => ({ ...prev, products: [...prev.products, newProd] }));
  };

  const updateProduct = (id: string, patch: Partial<MakerProduct>) => {
    setProfile((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const removeProduct = (id: string) => {
    setProfile((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== id),
    }));
  };

  const markShared = () => {
    setHasShared(true);
    try {
      localStorage.setItem("ihcv_has_shared_v1", "1");
    } catch {
      // ignore
    }
  };

  const postToX = () => {
    markShared();
    const url = `${window.location.origin}/${profile.username}`;
    const visibleCount = profile.products.filter((p) => !p.hidden).length;
    const text = `Just created my Proof-of-Work Indie Hacker CV on indiehackers.cv/${profile.username} (${formatMrr(profile.totalMrr)}/mo MRR, ${visibleCount} products shipped) 🚀`;
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const copyProfileLink = async () => {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/${profile.username}`
      );
      markShared();
      setSavedToast(false);
      setSaveMsg({
        type: "ok",
        text: isZh
          ? `已复制 indiehackers.cv/${profile.username}，去发给朋友或贴到社交主页吧！`
          : `Copied indiehackers.cv/${profile.username} — share it anywhere!`,
      });
    } catch {
      // ignore
    }
  };

  // Restore onboarding flags
  useEffect(() => {
    try {
      setHasShared(localStorage.getItem("ihcv_has_shared_v1") === "1");
      setOnboardingHidden(localStorage.getItem("ihcv_onboarding_hidden_v1") === "1");
    } catch {
      // ignore
    }
  }, []);

  // Debounced live handle availability check
  useEffect(() => {
    const handle = profile.username.trim().toLowerCase();
    if (!handle) {
      setHandleStatus("invalid");
      return;
    }
    setHandleStatus("checking");
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/username/check?username=${encodeURIComponent(handle)}`
        );
        const data = (await res.json()) as {
          reason?: "free" | "own" | "taken" | "reserved" | "invalid" | "curated";
        };
        setHandleStatus(data.reason || "idle");
      } catch {
        setHandleStatus("idle");
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [profile.username, userEmail]);

  const handleAvatarFile = async (file: File | undefined) => {
    if (!file) return;
    if (!userEmail) {
      setAuthModalOpen(true);
      return;
    }
    setAvatarUploading(true);
    setAvatarMsg(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/avatar", { method: "POST", body });
      const data = await res.json();
      if (!res.ok || !data.url) {
        setAvatarMsg(data.error || (isZh ? "上传失败" : "Upload failed"));
      } else {
        setProfile((prev) => ({ ...prev, avatarUrl: data.url }));
        setAvatarMsg(
          isZh ? "头像已上传，点击「保存并发布」生效。" : "Uploaded — Save to publish."
        );
      }
    } catch {
      setAvatarMsg(isZh ? "网络异常，上传失败。" : "Network error.");
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    setAccountMsg(null);
    try {
      const res = await fetch("/api/account/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: deleteConfirm }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAccountMsg(data.error || (isZh ? "注销失败" : "Delete failed"));
        return;
      }
      try {
        localStorage.removeItem(LOCAL_PROFILES_KEY);
        localStorage.removeItem("ihcv_has_shared_v1");
        localStorage.removeItem("ihcv_onboarding_hidden_v1");
      } catch {
        // ignore
      }
      await createClient()?.auth.signOut();
      window.location.href = "/?account_deleted=1";
    } catch {
      setAccountMsg(isZh ? "网络异常，请重试。" : "Network error, try again.");
    } finally {
      setDeletingAccount(false);
    }
  };

  const isPublished = savedSnapshot !== null;
  const visibleProductCount = profile.products.filter((p) => !p.hidden).length;
  const onboardingSteps: {
    key: string;
    done: boolean;
    title: string;
    desc: string;
    cta: string;
    action: () => void;
  }[] = [
    {
      key: "github",
      done: Boolean(profile.githubHandle),
      title: isZh ? "连接 GitHub" : "Connect GitHub",
      desc: isZh
        ? "自动带入头像、简介、技术栈和提交热力图"
        : "Auto-fill avatar, bio, stack and commit heatmap",
      cta: isZh ? "去连接" : "Connect",
      action: () => setActiveTab("profile"),
    },
    {
      key: "products",
      done: visibleProductCount > 0 && isPublished,
      title: isZh ? "导入你的产品" : "Import your products",
      desc: isZh
        ? "粘贴 App Store 开发者主页 / 官网 / GitHub 链接一键导入"
        : "Paste an App Store developer page, website or repo",
      cta: isZh ? "去导入" : "Import",
      action: () => setActiveTab("products"),
    },
    {
      key: "verify",
      done: profile.revenueSource !== "public_reported",
      title: isZh ? "验证真实收入" : "Verify revenue",
      desc: isZh
        ? "接入 Stripe / RevenueCat 等只读 Key，获得 Verified 徽章"
        : "Connect a read-only Stripe / RevenueCat key for a Verified badge",
      cta: isZh ? "去验证" : "Verify",
      action: () => setActiveTab("verify"),
    },
    {
      key: "publish",
      done: isPublished,
      title: isZh ? "保存并发布" : "Save & publish",
      desc: isZh
        ? `发布到 indiehackers.cv/${profile.username}`
        : `Go live at indiehackers.cv/${profile.username}`,
      cta: isZh ? "立即发布" : "Publish",
      action: () => void handleSave(),
    },
    {
      key: "share",
      done: hasShared,
      title: isZh ? "分享你的 CV" : "Share your CV",
      desc: isZh
        ? "复制链接或一键发到 X，让更多人看到你的作品"
        : "Copy your link or post it on X",
      cta: isZh ? "去分享" : "Share",
      action: () => setActiveTab("share"),
    },
  ];
  const onboardingDone = onboardingSteps.filter((s) => s.done).length;

  const inputClass =
    "mt-1.5 h-10 w-full rounded-xl border border-white/10 bg-black/50 px-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500/50 focus:outline-none";

  // Strict Auth Gate (Scheme A): unauthenticated visitors see a centered sign-in modal, never the editable studio
  if (supabaseReady && !authChecked) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-[#050507] px-4 text-zinc-400">
        <div className="flex items-center gap-2.5 font-mono text-xs">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
          <span>{isZh ? "正在验证登录状态…" : "Checking session…"}</span>
        </div>
      </div>
    );
  }

  if (supabaseReady && !userEmail) {
    const nextUrl = claimParam
      ? `/dashboard?claim=${encodeURIComponent(claimParam)}`
      : "/dashboard";
    return (
      <div className="fixed inset-0 z-[100] flex min-h-dvh items-center justify-center bg-black/80 p-4 backdrop-blur-md">
        <div
          className="relative max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-white/15 bg-[#0B0B0F] p-6 text-zinc-100 shadow-2xl"
          role="dialog"
          aria-modal="true"
          aria-label={isZh ? "登录进入 Maker Studio" : "Sign in to Maker Studio"}
        >
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h1 className="text-lg font-bold text-white">
                {isZh ? "登录进入工作台" : "Sign in to Maker Studio"}
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                {claimParam
                  ? isZh
                    ? `登录后即可认领专属短链 indiehackers.cv/${slugifyUsername(claimParam)} 并发布你的作品集。`
                    : `Sign in to claim indiehackers.cv/${slugifyUsername(claimParam)} and publish your CV.`
                  : isZh
                    ? "请先使用 Google、GitHub 或邮箱验证码登录，再管理你的 CV、产品与收入验真。"
                    : "Sign in with Google, GitHub, or Email to manage your CV, products, and revenue verification."}
              </p>
            </div>
            <Link
              href="/"
              aria-label={isZh ? "返回首页" : "Back to home"}
              title={isZh ? "返回首页" : "Back to home"}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 text-zinc-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </Link>
          </div>
          <AuthPanel
            compact
            nextPath={nextUrl}
            onSuccess={(email) => {
              setUserEmail(email);
              setAuthReloadKey((k) => k + 1);
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050507] text-zinc-100">
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {dict.dashboard.title}
            </h1>
            <Link
              href={`/${profile.username}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] text-zinc-300 transition-colors hover:border-emerald-500/40 hover:text-white"
            >
              <span>indiehackers.cv/{profile.username}</span>
              <ExternalLink className="h-3 w-3 text-emerald-400" />
            </Link>
            <button
              type="button"
              onClick={() => setActiveTab("settings")}
              title={isZh ? "点击切换公开/私密模式" : "Toggle Public / Private mode"}
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors",
                privateMode
                  ? "border-amber-500/35 bg-amber-500/10 text-amber-300"
                  : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
              )}
            >
              {privateMode ? (
                <>
                  <Lock className="h-2.5 w-2.5" />
                  <span>{isZh ? "仅自己可见" : "Private"}</span>
                </>
              ) : (
                <>
                  <Globe className="h-2.5 w-2.5" />
                  <span>{isZh ? "公开名片" : "Public"}</span>
                </>
              )}
            </button>
          </div>
          <p className="mt-1 text-xs text-zinc-400 sm:text-sm">
            {isZh
              ? "打理你的独立开发者名片、同步代码与发布战绩、查看访客数据。"
              : "Manage your maker card, sync proof-of-work & launch trophies, and track visitors."}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 lg:flex-nowrap">
          <Link
            href="/pricing"
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border px-3 font-mono text-[11px] font-bold uppercase",
              profile.plan === "lifetime"
                ? "border-amber-400/50 bg-amber-400/15 text-amber-300"
                : profile.plan === "pro"
                  ? "border-emerald-400/50 bg-emerald-400/15 text-emerald-300"
                  : "border-white/15 bg-white/5 text-zinc-400 hover:border-amber-400/40 hover:text-amber-300"
            )}
          >
            <Crown className="h-3.5 w-3.5" />
            <span>
              {profile.plan === "lifetime"
                ? "LIFETIME"
                : profile.plan === "pro"
                  ? "PRO"
                  : isZh
                    ? "免费版 · 升级"
                    : "FREE · UPGRADE"}
            </span>
          </Link>

          {(profile.plan === "pro" || profile.plan === "lifetime") && (
            <button
              type="button"
              onClick={async () => {
                const res = await fetch("/api/billing/portal", {
                  method: "POST",
                });
                const data = await res.json();
                if (data.url) {
                  window.location.href = data.url;
                } else {
                  setSaveMsg({
                    type: "err",
                    text:
                      data.error ||
                      (isZh
                        ? "暂未找到 Stripe 账单档案。"
                        : "No Stripe billing profile found."),
                  });
                }
              }}
              aria-label={isZh ? "管理 Stripe 账单与订阅" : "Manage Stripe Billing"}
              title={isZh ? "管理 Stripe 账单与订阅" : "Manage Stripe Billing"}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-zinc-300 hover:bg-white/10 hover:text-white"
            >
              <CreditCard className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setActiveTab(activeTab === "settings" ? "profile" : "settings")}
            aria-label={isZh ? "设置与隐私模式" : "Settings & Privacy"}
            title={isZh ? "设置（私密模式 / 认领 / 导出 / 注销）" : "Settings & Privacy"}
            className={cn(
              "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors",
              activeTab === "settings"
                ? "border-emerald-400/60 bg-emerald-400/15 text-emerald-300"
                : "border-white/15 bg-white/5 text-zinc-300 hover:bg-white/10 hover:text-white"
            )}
          >
            <Settings className="h-4 w-4" />
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setActiveTab(activeTab === "curate" ? "profile" : "curate")}
              aria-label={isZh ? "管理员后台" : "Admin Console"}
              title={isZh ? "管理员：AI 采集与投稿审核" : "Admin Console"}
              className={cn(
                "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors",
                activeTab === "curate"
                  ? "border-amber-400/60 bg-amber-400/15 text-amber-300"
                  : "border-white/15 bg-white/5 text-zinc-300 hover:bg-white/10 hover:text-white"
              )}
            >
              <ShieldCheck className="h-4 w-4" />
            </button>
          )}

          {supabaseReady &&
            (userEmail ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="h-9 max-w-[150px] shrink-0 truncate rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-medium text-zinc-300 hover:bg-white/10"
                title={`${userEmail} · ${dict.dashboard.signOut}`}
              >
                {userEmail.split("@")[0]} · {dict.dashboard.signOut}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-xl border border-white/15 bg-white/5 px-3.5 text-xs font-semibold text-white hover:bg-white/10"
              >
                {isZh ? "登录 / 注册" : "Sign in"}
              </button>
            ))}

          <button
            type="button"
            onClick={handleSave}
            title={
              isDirty
                ? isZh
                  ? "有未保存的修改"
                  : "You have unsaved changes"
                : undefined
            }
            className="relative inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-400 px-4 text-xs font-bold text-zinc-950 shadow-[0_0_20px_rgba(52,211,153,0.3)] transition-colors hover:bg-emerald-300"
          >
            {isDirty && !savedToast && (
              <span
                aria-hidden="true"
                className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-[#050507]"
              />
            )}
            {savedToast ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>{isZh ? "已保存" : "Saved"}</span>
              </>
            ) : (
              <>
                <Save className="h-3.5 w-3.5" />
                <span>{isZh ? "保存" : "Save"}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Mode Banner */}
      {upgradedParam && (
        <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-xs font-medium text-emerald-200">
          <div className="flex items-center gap-2">
            <Crown className="h-4 w-4 text-amber-400" />
            <span>
              {isZh
                ? `欢迎加入 Pro (${upgradedParam})！自定义域名与去水印已解锁。`
                : `Welcome to Pro (${upgradedParam})! Custom domain and white-label controls are unlocked.`}
            </span>
          </div>
        </div>
      )}

      {supabaseReady ? (
        userEmail ? (
          isDirty ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/[0.08] px-4 py-2.5 text-xs text-amber-200">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                {isZh
                  ? "有未保存的修改，点击右上角「保存」同步到云端"
                  : "You have unsaved changes — click Save to sync"}
              </span>
            </div>
          ) : null
        ) : (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs text-zinc-300">
            <span>
              {isZh
                ? "当前为本地预览模式：可自由编辑，登录后即可永久发布你的专属短链并同步云端。"
                : "Local preview mode: edit freely, then sign in to publish your vanity handle publicly."}
            </span>
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="inline-flex h-7 shrink-0 items-center rounded-lg bg-emerald-400/15 px-3 font-semibold text-emerald-300 transition-colors hover:bg-emerald-400/25"
            >
              {isZh ? "立即登录 →" : "Sign in →"}
            </button>
          </div>
        )
      ) : (
        <div className="mt-5 rounded-2xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          {dict.dashboard.demoNotice}
        </div>
      )}

      {saveMsg && (
        <div
          className={cn(
            "mt-3 rounded-2xl border px-4 py-2.5 text-xs font-medium",
            saveMsg.type === "ok"
              ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-200"
              : "border-red-500/35 bg-red-500/10 text-red-300"
          )}
        >
          {saveMsg.text}
        </div>
      )}

      {/* Onboarding checklist (only for brand-new users before first products/publish, never nags returning makers) */}
      {!onboardingHidden &&
        onboardingDone < onboardingSteps.length &&
        profile.products.length === 0 && (
        <div className="mt-5 rounded-3xl border border-emerald-500/25 bg-gradient-to-br from-emerald-500/[0.08] to-cyan-500/[0.04] p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-sm font-bold text-white">
                {isZh ? "5 步上线你的独立开发者 CV" : "Launch your indie CV in 5 steps"}
              </div>
              <div className="mt-0.5 text-[11px] text-zinc-400">
                {isZh
                  ? `已完成 ${onboardingDone}/${onboardingSteps.length} · 按顺序做完即可获得完整的公开主页`
                  : `${onboardingDone}/${onboardingSteps.length} done · finish these to get a complete public page`}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setOnboardingHidden(true);
                try {
                  localStorage.setItem("ihcv_onboarding_hidden_v1", "1");
                } catch {
                  // ignore
                }
              }}
              aria-label={isZh ? "隐藏上手清单" : "Dismiss checklist"}
              title={isZh ? "隐藏上手清单" : "Dismiss checklist"}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-500 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-emerald-400 transition-all"
              style={{ width: `${(onboardingDone / onboardingSteps.length) * 100}%` }}
            />
          </div>
          <ol className="mt-4 grid gap-2 sm:grid-cols-5">
            {onboardingSteps.map((step, i) => {
              const isNext =
                !step.done && onboardingSteps.findIndex((s) => !s.done) === i;
              return (
                <li
                  key={step.key}
                  className={cn(
                    "flex flex-col justify-between rounded-2xl border p-3",
                    step.done
                      ? "border-emerald-500/30 bg-emerald-500/[0.06]"
                      : isNext
                        ? "border-emerald-400/60 bg-black/40 shadow-[0_0_18px_rgba(52,211,153,0.15)]"
                        : "border-white/10 bg-black/30"
                  )}
                >
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-bold",
                          step.done
                            ? "bg-emerald-400 text-zinc-950"
                            : "border border-white/20 text-zinc-400"
                        )}
                      >
                        {step.done ? <Check className="h-3 w-3" /> : i + 1}
                      </span>
                      <span
                        className={cn(
                          "text-xs font-bold",
                          step.done ? "text-emerald-300" : "text-white"
                        )}
                      >
                        {step.title}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-snug text-zinc-400">
                      {step.desc}
                    </p>
                  </div>
                  {!step.done && (
                    <button
                      type="button"
                      onClick={step.action}
                      className={cn(
                        "mt-2.5 inline-flex h-7 items-center justify-center rounded-lg px-2.5 text-[11px] font-bold",
                        isNext
                          ? "bg-emerald-400 text-zinc-950 hover:bg-emerald-300"
                          : "border border-white/15 text-zinc-300 hover:bg-white/[0.06]"
                      )}
                    >
                      {step.cta}
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {/* Primary navigation: 3 focused core sections (Settings & Admin live in header icon buttons) */}
      {(() => {
        const homeTabs: TabKey[] = ["profile", "products"];
        const growthTabs: TabKey[] = ["analytics", "inbox", "digest", "share"];
        const newInquiries = inquiries.filter((i) => i.status === "new").length;
        const groups: { key: string; label: string; tab: TabKey; active: boolean; badge?: number }[] = [
          {
            key: "home",
            label: isZh ? `我的主页 (${visibleProductCount} 作品)` : `My Page (${visibleProductCount})`,
            tab: "profile",
            active: homeTabs.includes(activeTab),
          },
          {
            key: "verify",
            label: isZh ? "战绩认证" : "Proof & Trophies",
            tab: "verify",
            active: activeTab === "verify",
          },
          {
            key: "growth",
            label: isZh ? "数据与战报" : "Analytics & Digest",
            tab: "analytics",
            active: growthTabs.includes(activeTab),
            badge: newInquiries,
          },
        ];
        const homeSub: [TabKey, string][] = [
          ["profile", isZh ? "名片资料" : "Card Profile"],
          ["products", isZh ? `作品列表 (${visibleProductCount})` : `Products (${visibleProductCount})`],
        ];
        const growthSub: [TabKey, string, number?][] = [
          ["analytics", isZh ? "访客分析" : "Analytics"],
          ["inbox", isZh ? "商机收件箱" : "Inbox", newInquiries],
          ["digest", isZh ? "周五战报" : "Friday Digest"],
          ["share", isZh ? "分享与外嵌" : "Share & Embed"],
        ];
        const hints: Partial<Record<TabKey, string>> = isZh
          ? {
              profile: "编辑你的公开名片：短链、头像、一句话介绍和社交链接。",
              products: "管理你做过的产品：支持 App Store / 官网 / GitHub 一键导入、排序或隐藏。",
              verify: "同步 GitHub 26 周热力图、添加多平台发布战绩墙，或接入只读 Key 验真收入。",
              analytics: "实时查看你的主页浏览量、产品外链点击和访客来源。",
              inbox: "访客通过主页发来的合作、收购、赞助意向。",
              digest: "每周生成本周开发进展战报海报与社媒文案。",
              share: "复制主页链接、生成分享卡片，或把实时徽章嵌入你的网站 / GitHub README。",
              settings: "私密模式、本人所有权认领、数据导出与账号管理。",
              curate: "管理员：AI 采集与审核投稿。",
            }
          : {
              profile: "Edit your public card: handle, avatar, tagline and links.",
              products: "Manage shipped products: 1-click import, reorder, or hide with the eye icon.",
              verify: "Sync your 26-week GitHub heatmap, add Launch Trophies, or verify revenue.",
              analytics: "Track who viewed your page, clicked your products, and where they came from.",
              inbox: "Hire / acquire / sponsor requests sent from your page.",
              digest: "Generate weekly shipping recap posters & social copy.",
              share: "Copy your link, generate share cards, or embed live badges in your README.",
              settings: "Privacy mode, ownership verification, data export & account settings.",
              curate: "Admin: AI curation & submission review.",
            };
        return (
          <>
            <div className="mt-6 flex flex-wrap gap-1.5 border-b border-white/[0.08] pb-3">
              {groups.map((g) => (
                <button
                  key={g.key}
                  type="button"
                  onClick={() => setActiveTab(g.tab)}
                  className={cn(
                    "relative shrink-0 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-semibold transition-colors",
                    g.active
                      ? "bg-emerald-400 text-zinc-950"
                      : "text-zinc-400 hover:bg-white/[0.06] hover:text-white"
                  )}
                >
                  {g.label}
                  {g.badge ? (
                    <span className="ml-1.5 rounded-full bg-amber-400 px-1.5 font-mono text-[10px] font-bold text-zinc-950">
                      {g.badge}
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
            {homeTabs.includes(activeTab) && (
              <div className="mt-3 flex flex-wrap gap-1">
                {homeSub.map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveTab(key)}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-colors",
                      activeTab === key
                        ? "bg-white/10 text-white"
                        : "text-zinc-500 hover:bg-white/[0.05] hover:text-zinc-200"
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
            {growthTabs.includes(activeTab) && (
              <div className="mt-3 flex flex-wrap gap-1">
                {growthSub.map(([key, label, count]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveTab(key)}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-colors",
                      activeTab === key
                        ? "bg-white/10 text-white"
                        : "text-zinc-500 hover:bg-white/[0.05] hover:text-zinc-200"
                    )}
                  >
                    {label}
                    {count ? (
                      <span className="ml-1 font-mono text-amber-300">({count})</span>
                    ) : null}
                  </button>
                ))}
              </div>
            )}
            {hints[activeTab] && (
              <p className="mt-3 text-[11px] text-zinc-500">{hints[activeTab]}</p>
            )}
          </>
        );
      })()}

      {/* Settings: privacy mode, ownership claim shortcut, export & account deletion */}
      {activeTab === "settings" && (
        <div className="mt-6 space-y-4">
          <div className="rounded-3xl border border-amber-500/25 bg-[#0B0B0F] p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Lock className="h-4 w-4 text-amber-400" />
                  <span>
                    {isZh ? "私密模式（仅自己可见）" : "Private Mode (Only Visible to You)"}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                  {isZh
                    ? "开启后，你的主页会立即从首页公开广场隐藏，其他人访问你的短链也看不到资料；你仍可正常使用工作台、AI 诊断和数据分析。"
                    : "When enabled, your page is hidden from the public directory and blocked for non-owners while you use the studio privately."}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={privateMode}
                disabled={prefsSaving}
                onClick={() => {
                  const next = !privateMode;
                  setPrivateMode(next);
                  void handleSaveProfilePreferences({ privateMode: next });
                }}
                className={cn(
                  "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors",
                  privateMode
                    ? "border-amber-400 bg-amber-400"
                    : "border-white/15 bg-white/10"
                )}
              >
                <span
                  className={cn(
                    "inline-block h-5 w-5 rounded-full bg-zinc-950 shadow transition-transform",
                    privateMode ? "translate-x-6" : "translate-x-1"
                  )}
                />
              </button>
            </div>
          </div>

          <div className="rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <BadgeCheck className="h-4 w-4 text-emerald-400" />
                  <span>
                    {isZh ? "主页所有权验证 / 认领名人堂主页" : "Ownership Verification & Claim"}
                  </span>
                </div>
                <p className="mt-1 text-xs text-zinc-400">
                  {isZh
                    ? "仅在需要「本人已认证」徽章或接管平台预收录页面时使用。"
                    : "Only needed for a Verified Owner badge or claiming a pre-listed curated page."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowClaimCard(true);
                  setActiveTab("verify");
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
              >
                <span>{isZh ? "去验证所有权 →" : "Open Verification →"}</span>
              </button>
            </div>
          </div>

          <div className="rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-6">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <UserCog className="h-4 w-4 text-emerald-400" />
              <span>{isZh ? "账号" : "Account"}</span>
            </div>
            <div className="mt-3 grid gap-2 text-xs text-zinc-400 sm:grid-cols-2">
              <div>
                {isZh ? "登录邮箱：" : "Signed in as: "}
                <span className="font-mono text-zinc-200">{userEmail || "—"}</span>
              </div>
              <div>
                {isZh ? "当前方案：" : "Plan: "}
                <span className="font-mono text-zinc-200">
                  {(profile.plan || "free").toUpperCase()}
                </span>
                {!isPro && (
                  <Link href="/pricing" className="ml-2 text-emerald-400 hover:underline">
                    {isZh ? "升级" : "Upgrade"}
                  </Link>
                )}
              </div>
            </div>
            {!userEmail && (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="mt-4 inline-flex h-9 items-center rounded-xl bg-emerald-400 px-4 text-xs font-bold text-zinc-950 hover:bg-emerald-300"
              >
                {isZh ? "登录后管理账号" : "Sign in to manage account"}
              </button>
            )}
          </div>

          {userEmail && (
            <>
              <div className="rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-white">
                      {isZh ? "导出我的数据" : "Export my data"}
                    </div>
                    <p className="mt-1 text-[11px] text-zinc-400">
                      {isZh
                        ? "下载一份 JSON，包含资料、产品、收件箱、访客记录、战报与订单。"
                        : "Download a JSON file with your profile, products, inbox, analytics, digests and orders."}
                    </p>
                  </div>
                  <a
                    href="/api/account/export"
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 text-xs font-semibold text-zinc-200 hover:bg-white/10"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{isZh ? "下载 JSON" : "Download JSON"}</span>
                  </a>
                </div>
              </div>

              <div className="rounded-3xl border border-red-500/25 bg-red-500/[0.04] p-6">
                <div className="text-sm font-bold text-red-300">
                  {isZh ? "注销账号" : "Delete account"}
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
                  {isZh
                    ? `永久删除你的公开 CV（indiehackers.cv/${profile.username}）、全部产品、收件箱、访客记录、头像和登录账号，无法恢复。已付款订单记录会按财务合规要求匿名保留。`
                    : `Permanently deletes your public CV (indiehackers.cv/${profile.username}), products, inbox, analytics, avatar and login. This cannot be undone. Paid order records are kept anonymized for accounting.`}
                </p>
                <label className="mt-3 block text-[11px] text-zinc-400">
                  {isZh ? "输入 " : "Type "}
                  <span className="font-mono font-bold text-zinc-200">
                    {isPublished ? profile.username : userEmail}
                  </span>
                  {isZh ? " 以确认" : " to confirm"}
                </label>
                <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={deleteConfirm}
                    onChange={(e) => setDeleteConfirm(e.target.value)}
                    className="h-9 flex-1 rounded-xl border border-red-500/25 bg-black/50 px-3 font-mono text-xs text-zinc-100 focus:border-red-400/60 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleDeleteAccount}
                    disabled={
                      deletingAccount ||
                      deleteConfirm.trim().toLowerCase() !==
                        (isPublished ? profile.username : userEmail || "").toLowerCase()
                    }
                    className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-red-500 px-4 text-xs font-bold text-white hover:bg-red-400 disabled:opacity-40"
                  >
                    {deletingAccount ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                    <span>{isZh ? "永久注销" : "Delete forever"}</span>
                  </button>
                </div>
                {accountMsg && (
                  <p className="mt-2 text-xs font-medium text-red-300">{accountMsg}</p>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* Tab 1: My Page (Profile + Products) with Left Editor & Right Sticky Live Card Preview */}
      {(activeTab === "profile" || activeTab === "products") && (
        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0">
      {activeTab === "profile" && (
        <div className="grid gap-5 rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-6 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-zinc-400">
              {dict.dashboard.usernameLabel}
            </label>
            <div className="mt-1.5 flex items-center rounded-xl border border-white/10 bg-black/50 px-3">
              <span className="font-mono text-xs text-zinc-500">
                indiehackers.cv/
              </span>
              <input
                type="text"
                value={profile.username}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    username: slugifyUsername(e.target.value),
                  })
                }
                aria-describedby="handle-status"
                className="h-10 w-full bg-transparent font-mono text-sm font-bold text-emerald-300 focus:outline-none"
              />
              {handleStatus === "checking" ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-zinc-500" />
              ) : handleStatus === "free" || handleStatus === "own" ? (
                <Check className="h-4 w-4 shrink-0 text-emerald-400" />
              ) : handleStatus === "idle" ? null : (
                <X className="h-4 w-4 shrink-0 text-red-400" />
              )}
            </div>
            <p
              id="handle-status"
              className={cn(
                "mt-1 text-[11px]",
                handleStatus === "free" || handleStatus === "own"
                  ? "text-emerald-400"
                  : handleStatus === "checking" || handleStatus === "idle"
                    ? "text-zinc-500"
                    : "text-red-400"
              )}
            >
              {{
                idle: isZh ? "2–32 位小写字母、数字、- 或 _" : "2–32 chars: a-z, 0-9, - or _",
                checking: isZh ? "正在检查…" : "Checking…",
                free: isZh ? "可以使用" : "Available",
                own: isZh ? "这是你当前的短链" : "This is your current handle",
                taken: isZh ? "已被占用，换一个吧" : "Already taken",
                reserved: isZh ? "系统保留词，不可使用" : "Reserved word",
                invalid: isZh
                  ? "格式不对：2–32 位，小写字母/数字开头"
                  : "2–32 chars, start with a letter or digit",
                curated: isZh
                  ? "这是收录的创始人页面，可在「验证」里认领"
                  : "Curated founder page — claim it in Verify",
              }[handleStatus]}
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-400">
              {dict.dashboard.nameLabel}
            </label>
            <input
              type="text"
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-400">
              {dict.dashboard.locationLabel}
            </label>
            <input
              type="text"
              value={profile.location}
              onChange={(e) =>
                setProfile({ ...profile, location: e.target.value })
              }
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-400">
              {dict.dashboard.statusLabel}
            </label>
            <select
              value={profile.status}
              onChange={(e) =>
                setProfile({
                  ...profile,
                  status: e.target.value as AvailabilityStatus,
                })
              }
              className={inputClass}
            >
              {(
                Object.keys(dict.profile.statusLabels) as AvailabilityStatus[]
              ).map((st) => (
                <option key={st} value={st} className="bg-zinc-950">
                  {dict.profile.statusLabels[st]}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <label className="block text-xs font-semibold text-zinc-400">
                  {dict.dashboard.taglineLabel}
                </label>
                <button
                  type="button"
                  onClick={() => setShowSecondaryLang((v) => !v)}
                  className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-zinc-400 transition-colors hover:text-white"
                >
                  {showSecondaryLang
                    ? isZh
                      ? "收起英文版"
                      : "Hide Chinese"
                    : isZh
                      ? "+ 补充英文版"
                      : "+ Add Chinese"}
                </button>
              </div>
              <button
                type="button"
                onClick={handleAiPolish}
                disabled={aiPolishing}
                className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 text-[11px] font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20 disabled:opacity-50"
              >
                {aiPolishing ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Sparkles className="h-3 w-3" />
                )}
                <span>
                  {isZh
                    ? "AI 一键润色双语简介"
                    : "AI Polish Bilingual Bio"}
                </span>
              </button>
            </div>
            {aiNotice && (
              <p className="mt-1.5 text-xs text-emerald-400">{aiNotice}</p>
            )}
            <div className={cn("mt-1.5 grid gap-2", showSecondaryLang && "sm:grid-cols-2")}>
              {isZh ? (
                <>
                  <input
                    type="text"
                    value={profile.tagline.zh}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        tagline: { ...profile.tagline, zh: e.target.value },
                      })
                    }
                    placeholder="一句话介绍你在做什么（英文留空会自动复用）"
                    className="h-10 rounded-xl border border-white/10 bg-black/50 px-3 text-sm text-zinc-100 focus:border-emerald-500/50 focus:outline-none"
                  />
                  {showSecondaryLang && (
                    <input
                      type="text"
                      value={profile.tagline.en}
                      onChange={(e) =>
                        setProfile({
                          ...profile,
                          tagline: { ...profile.tagline, en: e.target.value },
                        })
                      }
                      placeholder="English tagline (optional)"
                      className="h-10 rounded-xl border border-white/10 bg-black/50 px-3 text-sm text-zinc-100 focus:border-emerald-500/50 focus:outline-none"
                    />
                  )}
                </>
              ) : (
                <>
                  <input
                    type="text"
                    value={profile.tagline.en}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        tagline: { ...profile.tagline, en: e.target.value },
                      })
                    }
                    placeholder="One-line tagline"
                    className="h-10 rounded-xl border border-white/10 bg-black/50 px-3 text-sm text-zinc-100 focus:border-emerald-500/50 focus:outline-none"
                  />
                  {showSecondaryLang && (
                    <input
                      type="text"
                      value={profile.tagline.zh}
                      onChange={(e) =>
                        setProfile({
                          ...profile,
                          tagline: { ...profile.tagline, zh: e.target.value },
                        })
                      }
                      placeholder="中文一句话简介（选填）"
                      className="h-10 rounded-xl border border-white/10 bg-black/50 px-3 text-sm text-zinc-100 focus:border-emerald-500/50 focus:outline-none"
                    />
                  )}
                </>
              )}
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-zinc-400">
              {dict.dashboard.bioLabel}
            </label>
            <div className={cn("mt-1.5 grid gap-2", showSecondaryLang && "sm:grid-cols-2")}>
              {isZh ? (
                <>
                  <textarea
                    rows={3}
                    value={profile.bio.zh}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        bio: { ...profile.bio, zh: e.target.value },
                      })
                    }
                    placeholder="简短介绍你的背景、专注方向或目前在做的产品..."
                    className="rounded-xl border border-white/10 bg-black/50 p-3 text-sm text-zinc-100 focus:border-emerald-500/50 focus:outline-none"
                  />
                  {showSecondaryLang && (
                    <textarea
                      rows={3}
                      value={profile.bio.en}
                      onChange={(e) =>
                        setProfile({
                          ...profile,
                          bio: { ...profile.bio, en: e.target.value },
                        })
                      }
                      placeholder="English bio (optional)"
                      className="rounded-xl border border-white/10 bg-black/50 p-3 text-sm text-zinc-100 focus:border-emerald-500/50 focus:outline-none"
                    />
                  )}
                </>
              ) : (
                <>
                  <textarea
                    rows={3}
                    value={profile.bio.en}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        bio: { ...profile.bio, en: e.target.value },
                      })
                    }
                    placeholder="Short bio about what you build..."
                    className="rounded-xl border border-white/10 bg-black/50 p-3 text-sm text-zinc-100 focus:border-emerald-500/50 focus:outline-none"
                  />
                  {showSecondaryLang && (
                    <textarea
                      rows={3}
                      value={profile.bio.zh}
                      onChange={(e) =>
                        setProfile({
                          ...profile,
                          bio: { ...profile.bio, zh: e.target.value },
                        })
                      }
                      placeholder="中文简介（选填）"
                      className="rounded-xl border border-white/10 bg-black/50 p-3 text-sm text-zinc-100 focus:border-emerald-500/50 focus:outline-none"
                    />
                  )}
                </>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-400">
              {isZh ? "头像" : "Avatar"}
            </label>
            <div className="mt-1.5 flex items-center gap-2.5">
              {profile.avatarUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={profile.avatarUrl}
                  alt={profile.name}
                  className="h-10 w-10 shrink-0 rounded-xl border border-white/15 object-cover"
                />
              ) : (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-600 font-mono text-xs font-bold text-white">
                  {profile.avatarInitials}
                </div>
              )}
              <label
                className={cn(
                  "inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-semibold text-zinc-200 hover:bg-white/10",
                  avatarUploading && "pointer-events-none opacity-60"
                )}
              >
                {avatarUploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                <span>{isZh ? "上传" : "Upload"}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="sr-only"
                  onChange={(e) => {
                    void handleAvatarFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
              <input
                type="url"
                value={profile.avatarUrl || ""}
                onChange={(e) =>
                  setProfile({ ...profile, avatarUrl: e.target.value })
                }
                placeholder={isZh ? "或粘贴图片链接" : "or paste image URL"}
                aria-label={isZh ? "头像图片链接" : "Avatar image URL"}
                className="h-10 min-w-0 flex-1 rounded-xl border border-white/10 bg-black/50 px-3 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500/50 focus:outline-none"
              />
            </div>
            <p className="mt-1 text-[11px] text-zinc-500">
              {avatarMsg ||
                (isZh ? "PNG / JPG / WebP / GIF，最大 2 MB" : "PNG, JPG, WebP or GIF, up to 2 MB")}
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-400">
              {isZh ? "个人网站 / 博客" : "Personal Website"}
            </label>
            <input
              type="url"
              value={profile.website || ""}
              onChange={(e) =>
                setProfile({ ...profile, website: e.target.value })
              }
              placeholder="https://yourdomain.com"
              className={cn(inputClass, "font-mono")}
            />
          </div>

          {/* Section 2: Compact 8-Platform Composable Picker (placed right after Identity) */}
          <div className="sm:col-span-2 rounded-2xl border border-white/10 bg-black/30 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-white">
                  {isZh
                    ? "社交与数据阵地（按需多选组合）"
                    : "Social & Proof Platforms (Pick Any Combination)"}
                </span>
                <p className="mt-0.5 text-[11px] text-zinc-500">
                  {isZh
                    ? "点选你活跃的平台，名片实时亮出对应入口；GitHub / App Store 支持一键导入。"
                    : "Toggle the platforms you use. Only selected platforms appear on your card; GitHub & App Store support 1-click import."}
                </p>
              </div>
              <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                {activePlatforms.length} / 8
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {(
                [
                  {
                    id: "x" as MakerPlatform,
                    badge: "𝕏",
                    badgeClass: "text-white",
                    name: "X",
                    activeRing: "border-white/35 bg-white/10 text-white",
                  },
                  {
                    id: "github" as MakerPlatform,
                    badge: "GH",
                    badgeClass: "text-emerald-400",
                    name: "GitHub",
                    activeRing: "border-emerald-500/45 bg-emerald-500/15 text-emerald-200",
                  },
                  {
                    id: "producthunt" as MakerPlatform,
                    badge: "P",
                    badgeClass: "text-orange-400",
                    name: "Product Hunt",
                    activeRing: "border-orange-500/45 bg-orange-500/15 text-orange-200",
                  },
                  {
                    id: "linkedin" as MakerPlatform,
                    badge: "in",
                    badgeClass: "text-sky-400",
                    name: "LinkedIn",
                    activeRing: "border-sky-500/45 bg-sky-500/15 text-sky-200",
                  },
                  {
                    id: "appstore" as MakerPlatform,
                    badge: "AS",
                    badgeClass: "text-blue-400",
                    name: "App Store",
                    activeRing: "border-blue-500/45 bg-blue-500/15 text-blue-200",
                  },
                  {
                    id: "jike" as MakerPlatform,
                    badge: "即",
                    badgeClass: "text-yellow-400",
                    name: isZh ? "即刻" : "Jike",
                    activeRing: "border-yellow-500/45 bg-yellow-500/15 text-yellow-200",
                  },
                  {
                    id: "xiaohongshu" as MakerPlatform,
                    badge: "红",
                    badgeClass: "text-rose-400",
                    name: isZh ? "小红书" : "RedNote",
                    activeRing: "border-rose-500/45 bg-rose-500/15 text-rose-200",
                  },
                  {
                    id: "youtube" as MakerPlatform,
                    badge: "▶",
                    badgeClass: "text-red-400",
                    name: isZh ? "YouTube / B站" : "YouTube / Bilibili",
                    activeRing: "border-red-500/45 bg-red-500/15 text-red-200",
                  },
                ] as const
              ).map((plat) => {
                const selected = activePlatforms.includes(plat.id);
                return (
                  <button
                    key={plat.id}
                    type="button"
                    onClick={() => {
                      const prev = activePlatformsRef.current;
                      const isSel = prev.includes(plat.id);
                      const next = isSel
                        ? prev.filter((p) => p !== plat.id)
                        : [...prev, plat.id];
                      activePlatformsRef.current = next;
                      const nextHeatmap = next.includes("github");
                      setActivePlatforms(next);
                      setShowGithubHeatmap(nextHeatmap);
                      void handleSaveProfilePreferences({
                        activePlatforms: next,
                        showGithubHeatmap: nextHeatmap,
                      });
                    }}
                    className={cn(
                      "inline-flex h-8 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition-all",
                      selected
                        ? plat.activeRing
                        : "border-white/10 bg-white/[0.02] text-zinc-500 hover:border-white/20 hover:text-zinc-200"
                    )}
                  >
                    <span className={cn("font-mono text-[11px] font-extrabold", selected ? plat.badgeClass : "text-zinc-500")}>
                      {plat.badge}
                    </span>
                    <span>{plat.name}</span>
                    {selected && <Check className="h-3 w-3 shrink-0" />}
                  </button>
                );
              })}
            </div>

            {activePlatforms.length > 0 && (
              <div className="mt-3.5 grid gap-3 border-t border-white/[0.08] pt-3.5 sm:grid-cols-2">
                {activePlatforms.includes("x") && (
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-300">
                      𝕏 X (Twitter) Handle
                    </label>
                    <input
                      type="text"
                      value={profile.xHandle || ""}
                      onChange={(e) =>
                        setProfile({
                          ...profile,
                          xHandle: e.target.value
                            .replace(/^https?:\/\/(?:www\.)?(?:x|twitter)\.com\//i, "")
                            .replace(/^@/, "")
                            .replace(/\/.*$/, ""),
                        })
                      }
                      placeholder="levelsio"
                      className="mt-1 h-9 w-full rounded-xl border border-white/10 bg-black/50 px-3 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500/50 focus:outline-none"
                    />
                  </div>
                )}

                {activePlatforms.includes("github") && (
                  <div>
                    <label className="block text-[11px] font-semibold text-emerald-300">
                      GH GitHub ({isZh ? "支持一键拉取头像与仓库" : "1-click import"})
                    </label>
                    <div className="mt-1 flex gap-2">
                      <input
                        type="text"
                        value={importGithubHandle || profile.githubHandle || ""}
                        onChange={(e) => {
                          const clean = e.target.value
                            .replace(/^https?:\/\/(?:www\.)?github\.com\//i, "")
                            .replace(/^@/, "")
                            .replace(/\/.*$/, "");
                          setImportGithubHandle(clean);
                          setProfile({ ...profile, githubHandle: clean });
                        }}
                        placeholder="github-username"
                        className="h-9 min-w-0 flex-1 rounded-xl border border-white/10 bg-black/50 px-3 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-400/50 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleImportGithub}
                        disabled={
                          importingGithub ||
                          !(importGithubHandle || profile.githubHandle || "").trim()
                        }
                        title={isZh ? "从 GitHub 导入头像、简介与 Top 仓库" : "Import avatar, bio & top repos"}
                        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-400/15 px-3 text-xs font-bold text-emerald-300 transition-colors hover:bg-emerald-400/25 disabled:opacity-40"
                      >
                        {importingGithub ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Download className="h-3.5 w-3.5" />
                        )}
                        <span>{isZh ? "一键导入" : "Import"}</span>
                      </button>
                    </div>
                  </div>
                )}

                {activePlatforms.includes("producthunt") && (
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label className="block text-[11px] font-semibold text-orange-300">
                        P Product Hunt Handle
                      </label>
                      <button
                        type="button"
                        onClick={() => setActiveTab("verify")}
                        className="text-[10.5px] font-semibold text-orange-400 hover:underline"
                      >
                        {isZh ? "+ 添加打榜战绩 →" : "+ Add launches →"}
                      </button>
                    </div>
                    <input
                      type="text"
                      value={profile.producthuntHandle || ""}
                      onChange={(e) =>
                        setProfile({
                          ...profile,
                          producthuntHandle: e.target.value
                            .replace(/^https?:\/\/(?:www\.)?producthunt\.com\/@?/i, "")
                            .replace(/^@/, "")
                            .replace(/\/.*$/, ""),
                        })
                      }
                      placeholder="yourhandle"
                      className="mt-1 h-9 w-full rounded-xl border border-white/10 bg-black/50 px-3 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-orange-400/50 focus:outline-none"
                    />
                  </div>
                )}

                {activePlatforms.includes("linkedin") && (
                  <div>
                    <label className="block text-[11px] font-semibold text-sky-300">
                      in LinkedIn
                    </label>
                    <input
                      type="text"
                      value={profile.linkedinHandle || ""}
                      onChange={(e) =>
                        setProfile({
                          ...profile,
                          linkedinHandle: e.target.value
                            .replace(/^https?:\/\/(?:www\.)?linkedin\.com\/in\//i, "")
                            .replace(/\/.*$/, ""),
                        })
                      }
                      placeholder="in/your-name"
                      className="mt-1 h-9 w-full rounded-xl border border-white/10 bg-black/50 px-3 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-sky-400/50 focus:outline-none"
                    />
                  </div>
                )}

                {activePlatforms.includes("appstore") && (
                  <div>
                    <label className="block text-[11px] font-semibold text-blue-300">
                      AS App Store ({isZh ? "开发者主页 · 一键导 App" : "Developer URL · Batch Import"})
                    </label>
                    <div className="mt-1 flex gap-2">
                      <input
                        type="url"
                        value={profile.appstoreUrl || ""}
                        onChange={(e) =>
                          setProfile({ ...profile, appstoreUrl: e.target.value })
                        }
                        placeholder="https://apps.apple.com/developer/..."
                        className="h-9 min-w-0 flex-1 rounded-xl border border-white/10 bg-black/50 px-3 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-blue-400/50 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => void handleImportProductUrl(profile.appstoreUrl)}
                        disabled={importingProduct || !(profile.appstoreUrl || "").trim()}
                        title={isZh ? "从 App Store 开发者主页一键批量导入全部已上架 App" : "Batch import all live apps"}
                        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-blue-400/15 px-3 text-xs font-bold text-blue-300 transition-colors hover:bg-blue-400/25 disabled:opacity-40"
                      >
                        {importingProduct ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Download className="h-3.5 w-3.5" />
                        )}
                        <span>{isZh ? "导 App" : "Import"}</span>
                      </button>
                    </div>
                  </div>
                )}

                {activePlatforms.includes("jike") && (
                  <div>
                    <label className="block text-[11px] font-semibold text-yellow-300">
                      {isZh ? "即 即刻个人主页链接" : "Jike Profile URL"}
                    </label>
                    <input
                      type="url"
                      value={profile.jikeUrl || ""}
                      onChange={(e) =>
                        setProfile({ ...profile, jikeUrl: e.target.value })
                      }
                      placeholder="https://web.okjike.com/u/..."
                      className="mt-1 h-9 w-full rounded-xl border border-white/10 bg-black/50 px-3 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-yellow-400/50 focus:outline-none"
                    />
                  </div>
                )}

                {activePlatforms.includes("xiaohongshu") && (
                  <div>
                    <label className="block text-[11px] font-semibold text-rose-300">
                      {isZh ? "红 小红书主页链接" : "RedNote (Xiaohongshu) URL"}
                    </label>
                    <input
                      type="url"
                      value={profile.xiaohongshuUrl || ""}
                      onChange={(e) =>
                        setProfile({ ...profile, xiaohongshuUrl: e.target.value })
                      }
                      placeholder="https://www.xiaohongshu.com/user/profile/..."
                      className="mt-1 h-9 w-full rounded-xl border border-white/10 bg-black/50 px-3 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-rose-400/50 focus:outline-none"
                    />
                  </div>
                )}

                {activePlatforms.includes("youtube") && (
                  <div>
                    <label className="block text-[11px] font-semibold text-red-300">
                      {isZh ? "▶ YouTube / B站（贴链接自动识别）" : "▶ YouTube / Bilibili"}
                    </label>
                    <input
                      type="text"
                      value={profile.youtubeUrl || ""}
                      onChange={(e) =>
                        setProfile({ ...profile, youtubeUrl: e.target.value })
                      }
                      placeholder="@channel / https://space.bilibili.com/..."
                      className="mt-1 h-9 w-full rounded-xl border border-white/10 bg-black/50 px-3 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-red-400/50 focus:outline-none"
                    />
                  </div>
                )}
              </div>
            )}

            {importProductMsg && activeTab === "profile" && (
              <p
                className={cn(
                  "mt-2.5 text-xs font-medium",
                  importProductMsg.type === "ok" ? "text-emerald-300" : "text-red-300"
                )}
              >
                {importProductMsg.text}
              </p>
            )}

            {importMsg && (
              <p
                className={cn(
                  "mt-2.5 text-xs font-medium",
                  importMsg.type === "ok" ? "text-emerald-300" : "text-red-300"
                )}
              >
                {importMsg.text}
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-zinc-400">
              {isZh ? "技能 / 技术栈标签（逗号分隔）" : "Skills / Tech Stack (comma separated)"}
            </label>
            <input
              type="text"
              value={stackInput}
              onChange={(e) => setStackInput(e.target.value)}
              placeholder="Next.js, Supabase, Stripe, Product Design, SEO"
              className={cn(inputClass, "font-mono")}
            />
          </div>

          {/* Extra Showcase Modules Chooser */}
          <div className="sm:col-span-2 rounded-2xl border border-white/10 bg-black/30 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-white">
                  {isZh
                    ? "主页附加展示模块"
                    : "Additional Showcase Modules"}
                </span>
                <p className="mt-0.5 text-[11px] text-zinc-500">
                  {isZh
                    ? "按需决定是否在公开名片上展示发布战绩墙与营收曲线。"
                    : "Toggle Launch Trophies and Public MRR Chart on your public card."}
                </p>
              </div>
              <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                {isZh ? "即时生效" : "Instant"}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {(
                [
                  ...(activePlatforms.includes("github")
                    ? [
                        {
                          key: "github",
                          label: isZh ? "GitHub 26 周热力图" : "GitHub 26w Heatmap",
                          active: showGithubHeatmap,
                          onToggle: () => {
                            const next = !showGithubHeatmap;
                            setShowGithubHeatmap(next);
                            void handleSaveProfilePreferences({ showGithubHeatmap: next });
                          },
                        },
                      ]
                    : []),
                  {
                    key: "trophies",
                    label: isZh ? "发布战绩墙 (PH/App Store/HN)" : "Launch Trophies Wall",
                    active: showLaunchTrophies,
                    onToggle: () => {
                      const next = !showLaunchTrophies;
                      setShowLaunchTrophies(next);
                      void handleSaveProfilePreferences({ showLaunchTrophies: next });
                    },
                  },
                  {
                    key: "revenue",
                    label: isZh ? "公开营收与 MRR 曲线" : "Public MRR Chart",
                    active: !shipModeEnabled,
                    onToggle: () => {
                      const nextShipMode = !shipModeEnabled;
                      setShipModeEnabled(nextShipMode);
                      void handleSaveProfilePreferences({ shipModeEnabled: nextShipMode });
                    },
                  },
                ]
              ).map((mod) => (
                <button
                  key={mod.key}
                  type="button"
                  disabled={prefsSaving}
                  onClick={mod.onToggle}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors",
                    mod.active
                      ? "border-emerald-500/45 bg-emerald-500/15 text-emerald-300"
                      : "border-white/10 bg-white/[0.03] text-zinc-500 hover:text-zinc-300"
                  )}
                >
                  {mod.active ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <span className="h-3.5 w-3.5 rounded-full border border-zinc-600" />
                  )}
                  <span>{mod.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Milestones Timeline Editor */}
          <div className="sm:col-span-2 rounded-2xl border border-white/10 bg-black/30 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white">
                {isZh
                  ? "创业里程碑时间线 (Milestones)"
                  : "Founder Milestones Timeline"}
              </span>
              <button
                type="button"
                onClick={addMilestone}
                aria-label={isZh ? "添加里程碑" : "Add milestone"}
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 text-[11px] font-semibold text-emerald-300 hover:bg-white/10"
              >
                <Plus className="h-3 w-3" />
                <span>{isZh ? "新增" : "Add"}</span>
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {profile.milestones.length === 0 ? (
                <p className="text-xs text-zinc-500">
                  {isZh
                    ? "暂无里程碑，点右上角「新增」记录首笔收入、产品上线或出售节点。"
                    : "No milestones yet. Add key launches, first revenue, or exit milestones."}
                </p>
              ) : (
                profile.milestones.map((m, idx) => (
                  <div
                    key={`${m.year}-${idx}`}
                    className="grid gap-2 sm:grid-cols-12"
                  >
                    <input
                      type="text"
                      value={m.year}
                      onChange={(e) =>
                        updateMilestone(idx, { year: e.target.value })
                      }
                      placeholder="2026"
                      className="h-9 rounded-xl border border-white/10 bg-black/50 px-2.5 font-mono text-xs text-emerald-300 sm:col-span-2"
                    />
                    <input
                      type="text"
                      value={m.metric || ""}
                      onChange={(e) =>
                        updateMilestone(idx, { metric: e.target.value })
                      }
                      placeholder="$1k MRR"
                      className="h-9 rounded-xl border border-white/10 bg-black/50 px-2.5 font-mono text-xs text-zinc-200 sm:col-span-2"
                    />
                    <input
                      type="text"
                      value={isZh ? m.title.zh || m.title.en : m.title.en}
                      onChange={(e) =>
                        updateMilestone(
                          idx,
                          isZh
                            ? { zh: e.target.value, en: m.title.en || e.target.value }
                            : { en: e.target.value, zh: m.title.zh || e.target.value }
                        )
                      }
                      placeholder={
                        isZh
                          ? "里程碑内容（例如：上线 30 天破 $1k MRR）"
                          : "Milestone description..."
                      }
                      className="h-9 rounded-xl border border-white/10 bg-black/50 px-3 text-xs text-zinc-100 sm:col-span-7"
                    />
                    <div className="flex items-center justify-end sm:col-span-1">
                      <button
                        type="button"
                        onClick={() => removeMilestone(idx)}
                        aria-label="Delete milestone"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 text-zinc-500 hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-zinc-400">
              {dict.dashboard.themeLabel}
            </label>
            <div className="mt-2 grid grid-cols-3 gap-3">
              {(
                [
                  [
                    "terminal",
                    "Obsidian Dark",
                    "bg-[#09090D] border-emerald-500/40 text-white",
                  ],
                  [
                    "minimal",
                    "Minimal Light",
                    "bg-white border-zinc-300 text-zinc-900",
                  ],
                  [
                    "paper",
                    "Warm Paper",
                    "bg-[#F6F2EA] border-stone-300 text-stone-900",
                  ],
                ] as const
              ).map(([key, label, previewClass]) => {
                const proTheme = key !== "minimal";
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() =>
                      setProfile({ ...profile, theme: key as ProfileTheme })
                    }
                    className={cn(
                      "flex items-center justify-between rounded-2xl border-2 p-3 text-left text-xs font-bold transition-all",
                      previewClass,
                      profile.theme === key
                        ? "ring-2 ring-emerald-400 ring-offset-2 ring-offset-[#0B0B0F]"
                        : "opacity-75 hover:opacity-100"
                    )}
                  >
                    <span>{label}</span>
                    {proTheme && !isPro && (
                      <span className="rounded bg-amber-400/20 px-1.5 py-0.5 font-mono text-[9px] font-black uppercase text-amber-500">
                        PRO
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {!isPro && profile.theme !== "minimal" && (
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
                <span>
                  {isZh
                    ? "正在预览 Pro 专属主题：免费版保存发布将默认使用 Minimal Light，升级 Pro ($5/月 或 $39 终身) 立即启用。"
                    : "Previewing a Pro theme: Free plan publishes with Minimal Light. Upgrade to Pro ($5/mo or $39 Lifetime) to publish this theme."}
                </span>
                <Link
                  href="/pricing"
                  className="shrink-0 font-mono font-bold text-amber-300 underline hover:text-amber-200"
                >
                  {isZh ? "升级解锁 →" : "Upgrade →"}
                </Link>
              </div>
            )}
          </div>

          {/* Pro Custom Domain & Branding Settings */}
          <div className="sm:col-span-2 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.04] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {isPro ? (
                  <Crown className="h-4 w-4 text-amber-400" />
                ) : (
                  <Lock className="h-4 w-4 text-amber-400" />
                )}
                <span className="text-xs font-bold text-white">
                  {isZh
                    ? "Pro 自定义域名与去水印"
                    : "Pro Custom Domain & White-Label"}
                </span>
                <span className="rounded-md bg-amber-400/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                  {isPro ? (isZh ? "已解锁" : "UNLOCKED") : "PRO"}
                </span>
              </div>
              {!isPro && (
                <Link
                  href="/pricing"
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-2.5 py-1 font-mono text-[11px] font-bold text-zinc-950 hover:bg-amber-300"
                >
                  <span>{isZh ? "升级 Pro 解锁 →" : "Upgrade to Pro →"}</span>
                </Link>
              )}
            </div>
            <div
              className={cn(
                "mt-3 grid gap-3 sm:grid-cols-2",
                !isPro && "opacity-60"
              )}
            >
              <div>
                <label className="block text-[11px] font-semibold text-zinc-400">
                  {isZh ? "自定义域名 (CNAME)" : "Custom Domain (CNAME)"}
                </label>
                <div className="mt-1 flex items-center gap-2 rounded-xl border border-white/10 bg-black/50 px-3">
                  <Globe className="h-3.5 w-3.5 text-zinc-500" />
                  <input
                    type="text"
                    disabled={!isPro}
                    value={isPro ? profile.customDomain || "" : ""}
                    onChange={(e) =>
                      setProfile({ ...profile, customDomain: e.target.value })
                    }
                    placeholder={
                      isPro
                        ? "cv.yourdomain.com"
                        : isZh
                          ? "升级 Pro 后绑定专属域名"
                          : "Upgrade to Pro to bind custom domain"
                    }
                    className="h-9 w-full bg-transparent font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none disabled:cursor-not-allowed"
                  />
                </div>
                {isPro && profile.customDomain && (
                  <p className="mt-1.5 font-mono text-[10px] leading-relaxed text-zinc-400">
                    {isZh
                      ? `DNS 配置：将 ${profile.customDomain} 的 CNAME 指向 cname.vercel-dns.com，保存后自动生效。`
                      : `DNS: Point CNAME for ${profile.customDomain} → cname.vercel-dns.com and save.`}
                  </p>
                )}
              </div>
              <div className="flex items-end">
                <label
                  className={cn(
                    "flex h-9 w-full items-center justify-between rounded-xl border border-white/10 bg-black/50 px-3 text-xs text-zinc-300",
                    isPro ? "cursor-pointer" : "cursor-not-allowed"
                  )}
                >
                  <span>
                    {isZh
                      ? "隐藏页脚 indiehackers.cv 品牌"
                      : "Hide indiehackers.cv footer branding"}
                  </span>
                  <input
                    type="checkbox"
                    disabled={!isPro}
                    checked={isPro && Boolean(profile.hideBranding)}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        hideBranding: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-emerald-400 disabled:cursor-not-allowed"
                  />
                </label>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Products */}
      {activeTab === "products" && (
        <div className="mt-6 space-y-4">
          {/* 1-Click Import Product from App Store / GitHub / Website URL */}
          <div className="rounded-3xl border border-emerald-500/25 bg-emerald-500/[0.05] p-5">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-white">
                  <Sparkles className="h-4 w-4 text-emerald-400" />
                  <span>
                    {isZh
                      ? "一键导入：App Store 开发者主页批量扫描 / 单个 App / GitHub / 官网"
                      : "1-Click Import: App Store Developer Batch, App, GitHub, or Website"}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-zinc-400">
                  {isZh
                    ? "粘贴 apps.apple.com/developer/... 一次批量导入全部已上线发版 App（含真实官方图标），也支持单个 App Store、GitHub 或官网链接。"
                    : "Paste apps.apple.com/developer/... to bulk-import all live published App Store apps with real icons, or paste any single App Store, GitHub, or website URL."}
                </p>
              </div>
              <div className="flex w-full gap-2 sm:w-auto">
                <input
                  type="url"
                  value={importProductUrl}
                  onChange={(e) => setImportProductUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleImportProductUrl();
                    }
                  }}
                  placeholder="apps.apple.com/developer/id... 或产品网址"
                  className="h-9 flex-1 rounded-xl border border-white/10 bg-black/50 px-3 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-400/50 focus:outline-none sm:w-72"
                />
                <button
                  type="button"
                  onClick={() => void handleImportProductUrl()}
                  disabled={importingProduct || !importProductUrl.trim()}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-400 px-3.5 text-xs font-bold text-zinc-950 hover:bg-emerald-300 disabled:opacity-50"
                >
                  {importingProduct ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                  <span>{isZh ? "一键添加" : "Import"}</span>
                </button>
              </div>
            </div>
            {importProductMsg && (
              <p
                className={cn(
                  "mt-2.5 text-xs font-medium",
                  importProductMsg.type === "ok"
                    ? "text-emerald-300"
                    : "text-red-300"
                )}
              >
                {importProductMsg.text}
              </p>
            )}

            {pendingImport && (
              <div className="mt-4 rounded-2xl border border-white/10 bg-black/40 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">
                    {isZh
                      ? `${pendingImport.artistName || "该开发者"} 名下 ${pendingImport.products.length} 款已上架 App，勾选要展示的：`
                      : `${pendingImport.products.length} live apps by ${pendingImport.artistName || "this developer"} — pick the ones to show:`}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPendingImport((prev) =>
                        prev
                          ? {
                              ...prev,
                              selected:
                                prev.selected.length === prev.products.length
                                  ? []
                                  : prev.products.map((p) => p.id),
                            }
                          : prev
                      )
                    }
                    className="font-mono text-[11px] text-zinc-400 hover:text-emerald-300"
                  >
                    {pendingImport.selected.length === pendingImport.products.length
                      ? isZh
                        ? "全不选"
                        : "Select none"
                      : isZh
                        ? "全选"
                        : "Select all"}
                  </button>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {pendingImport.products.map((p) => {
                    const exists = findExistingProductIdx(profile.products, p) >= 0;
                    const checked = pendingImport.selected.includes(p.id);
                    return (
                      <label
                        key={p.id}
                        className={cn(
                          "flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 transition-colors",
                          checked
                            ? "border-emerald-500/40 bg-emerald-500/[0.06]"
                            : "border-white/10 bg-white/[0.02] opacity-70 hover:opacity-100"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setPendingImport((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    selected: e.target.checked
                                      ? [...prev.selected, p.id]
                                      : prev.selected.filter((id) => id !== p.id),
                                  }
                                : prev
                            )
                          }
                          className="h-4 w-4 shrink-0 accent-emerald-400"
                        />
                        <ProductIcon
                          icon={p.icon}
                          name={p.name}
                          url={p.url}
                          size="md"
                          className="h-9 w-9 rounded-lg"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-semibold text-white">
                            {p.name}
                          </div>
                          <div className="font-mono text-[10px] text-zinc-500">
                            {p.launchedYear}
                            {exists ? (isZh ? " · 已在列表" : " · already added") : ""}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
                <div className="mt-3 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingImport(null)}
                    aria-label={isZh ? "取消导入" : "Cancel import"}
                    className="inline-flex h-8 items-center rounded-lg border border-white/10 px-3 text-xs text-zinc-300 hover:bg-white/[0.06]"
                  >
                    {isZh ? "取消" : "Cancel"}
                  </button>
                  <button
                    type="button"
                    onClick={confirmPendingImport}
                    disabled={pendingImport.selected.length === 0}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-400 px-3 text-xs font-bold text-zinc-950 hover:bg-emerald-300 disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>
                      {isZh
                        ? `添加 ${pendingImport.selected.length} 款`
                        : `Add ${pendingImport.selected.length}`}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {profile.products.map((product, productIdx) => (
            <div
              key={product.id}
              className={cn(
                "relative rounded-3xl border bg-[#0B0B0F] p-5 transition-opacity",
                product.hidden
                  ? "border-dashed border-white/15 opacity-60 hover:opacity-90"
                  : "border-white/[0.08]"
              )}
            >
              {product.hidden && (
                <span className="absolute -top-2.5 left-5 inline-flex items-center gap-1 rounded-full border border-white/15 bg-zinc-900 px-2 py-0.5 font-mono text-[10px] font-bold text-zinc-300">
                  <EyeOff className="h-3 w-3" />
                  {isZh ? "已隐藏 · 不在公开 CV 显示" : "Hidden · not on public CV"}
                </span>
              )}
              <div className="grid gap-3 sm:grid-cols-12">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-zinc-500">
                    Icon (URL / Emoji)
                  </label>
                  <div className="mt-1 flex items-center gap-2">
                    <ProductIcon
                      icon={product.icon}
                      name={product.name}
                      url={product.url}
                      size="md"
                      className="h-10 w-10 rounded-xl border border-white/10 bg-white/[0.04]"
                    />
                    <input
                      type="text"
                      value={product.icon}
                      onChange={(e) =>
                        updateProduct(product.id, { icon: e.target.value })
                      }
                      placeholder="https://... or 🚀"
                      className={cn(
                        "h-10 min-w-0 flex-1 rounded-xl border border-white/10 bg-black/50 px-2.5 text-zinc-200",
                        /^https?:\/\/|^\//.test(product.icon || "")
                          ? "font-mono text-[10px]"
                          : "text-center text-base"
                      )}
                    />
                  </div>
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-semibold text-zinc-500">
                    Product Name
                  </label>
                  <input
                    type="text"
                    value={product.name}
                    onChange={(e) =>
                      updateProduct(product.id, { name: e.target.value })
                    }
                    className="mt-1 h-10 w-full rounded-xl border border-white/10 bg-black/50 px-3 text-sm font-semibold text-white"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-semibold text-zinc-500">
                    Status
                  </label>
                  <select
                    value={product.status}
                    onChange={(e) =>
                      updateProduct(product.id, {
                        status: e.target.value as ProductStatus,
                      })
                    }
                    className="mt-1 h-10 w-full rounded-xl border border-white/10 bg-black/50 px-3 text-sm text-zinc-100"
                  >
                    <option value="active" className="bg-zinc-950">
                      Active
                    </option>
                    <option value="acquired" className="bg-zinc-950">
                      Acquired / Exit
                    </option>
                    <option value="graveyard" className="bg-zinc-950">
                      Graveyard
                    </option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-zinc-500">
                    {product.status === "acquired"
                      ? "Exit Price"
                      : "MRR ($/mo)"}
                  </label>
                  {product.status === "acquired" ? (
                    <input
                      type="text"
                      value={product.exitPrice || ""}
                      onChange={(e) =>
                        updateProduct(product.id, { exitPrice: e.target.value })
                      }
                      placeholder="$50k"
                      className="mt-1 h-10 w-full rounded-xl border border-white/10 bg-black/50 px-3 font-mono text-sm text-emerald-300"
                    />
                  ) : (
                    <input
                      type="number"
                      min={0}
                      value={product.mrr}
                      onChange={(e) =>
                        updateProduct(product.id, {
                          mrr: Number(e.target.value) || 0,
                        })
                      }
                      className="mt-1 h-10 w-full rounded-xl border border-white/10 bg-black/50 px-3 font-mono text-sm text-emerald-300"
                    />
                  )}
                </div>
                <div className="flex items-end justify-end gap-1 sm:col-span-2">
                  <div className="flex flex-col gap-0.5">
                    <button
                      type="button"
                      onClick={() => moveProduct(product.id, -1)}
                      disabled={productIdx === 0}
                      aria-label={isZh ? "上移" : "Move up"}
                      title={isZh ? "上移" : "Move up"}
                      className="inline-flex h-[19px] w-7 items-center justify-center rounded-md border border-white/10 text-zinc-500 hover:border-emerald-500/40 hover:text-emerald-300 disabled:opacity-30 disabled:hover:border-white/10 disabled:hover:text-zinc-500"
                    >
                      <ChevronUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveProduct(product.id, 1)}
                      disabled={productIdx === profile.products.length - 1}
                      aria-label={isZh ? "下移" : "Move down"}
                      title={isZh ? "下移" : "Move down"}
                      className="inline-flex h-[19px] w-7 items-center justify-center rounded-md border border-white/10 text-zinc-500 hover:border-emerald-500/40 hover:text-emerald-300 disabled:opacity-30 disabled:hover:border-white/10 disabled:hover:text-zinc-500"
                    >
                      <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateProduct(product.id, { hidden: !product.hidden })
                    }
                    aria-label={
                      product.hidden
                        ? isZh
                          ? `在公开 CV 显示 ${product.name}`
                          : `Show ${product.name} on public CV`
                        : isZh
                          ? `在公开 CV 隐藏 ${product.name}`
                          : `Hide ${product.name} from public CV`
                    }
                    title={
                      product.hidden
                        ? isZh
                          ? "已隐藏，点击重新显示"
                          : "Hidden — click to show"
                        : isZh
                          ? "从公开 CV 隐藏（保留在后台）"
                          : "Hide from public CV (keep in dashboard)"
                    }
                    className={cn(
                      "inline-flex h-10 w-10 items-center justify-center rounded-xl border",
                      product.hidden
                        ? "border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20"
                        : "border-white/10 text-zinc-500 hover:border-emerald-500/40 hover:text-emerald-300"
                    )}
                  >
                    {product.hidden ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeProduct(product.id)}
                    aria-label={isZh ? `删除 ${product.name}` : `Delete ${product.name}`}
                    title={isZh ? "删除（保存后生效）" : "Delete (applies on Save)"}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 text-zinc-500 hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="sm:col-span-4">
                  <input
                    type="text"
                    value={product.tagline.en}
                    onChange={(e) =>
                      updateProduct(product.id, {
                        tagline: { ...product.tagline, en: e.target.value },
                      })
                    }
                    placeholder="Short English description"
                    className="h-9 w-full rounded-xl border border-white/10 bg-black/40 px-3 text-xs text-zinc-200"
                  />
                </div>
                <div className="sm:col-span-4">
                  <input
                    type="text"
                    value={product.tagline.zh}
                    onChange={(e) =>
                      updateProduct(product.id, {
                        tagline: { ...product.tagline, zh: e.target.value },
                      })
                    }
                    placeholder="中文一句话简介"
                    className="h-9 w-full rounded-xl border border-white/10 bg-black/40 px-3 text-xs text-zinc-200"
                  />
                </div>
                <div className="sm:col-span-4">
                  <input
                    type="url"
                    value={product.url || ""}
                    onChange={(e) =>
                      updateProduct(product.id, { url: e.target.value })
                    }
                    placeholder="https://yourproduct.com"
                    className="h-9 w-full rounded-xl border border-white/10 bg-black/40 px-3 font-mono text-xs text-zinc-300"
                  />
                </div>

                {/* Project For Sale / Data Room Switch (for Active products) */}
                {product.status === "active" && (
                  <div className="sm:col-span-12 space-y-3 rounded-2xl border border-amber-500/20 bg-amber-500/[0.04] px-3.5 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-amber-200">
                        <input
                          type="checkbox"
                          checked={Boolean(product.forSale)}
                          onChange={(e) =>
                            updateProduct(product.id, {
                              forSale: e.target.checked,
                              slug:
                                product.slug ||
                                slugifyUsername(product.name) ||
                                product.id,
                            })
                          }
                          className="h-4 w-4 accent-amber-400"
                        />
                        <Tag className="h-3.5 w-3.5 text-amber-400" />
                        <span>
                          {isZh
                            ? "挂牌待售（开启专属 Micro-SaaS 尽调页）"
                            : "List Project For Sale (Enable Verified Data Room)"}
                        </span>
                      </label>
                      {product.forSale && (
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/${profile.username}/${encodeURIComponent(product.slug || slugifyUsername(product.name) || product.id)}/sale`}
                            className="inline-flex h-7 items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-400/15 px-2.5 font-mono text-[11px] font-bold text-amber-300 hover:bg-amber-400/25"
                          >
                            <span>
                              {isZh ? "打开尽调页" : "Open Data Room"}
                            </span>
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await fetch("/api/checkout", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  plan: "sale_boost",
                                  username: profile.username,
                                  productId: product.id,
                                  productName: product.name,
                                }),
                              });
                              const data = await res.json();
                              if (data.checkoutUrl) {
                                window.location.href = data.checkoutUrl;
                              } else {
                                setSaveMsg({
                                  type: "ok",
                                  text:
                                    data.message ||
                                    "Sale Boost ($29) checkout ready.",
                                });
                              }
                            }}
                            className="inline-flex h-7 items-center gap-1 rounded-lg bg-amber-400 px-2.5 font-mono text-[11px] font-bold text-zinc-950 hover:bg-amber-300"
                          >
                            <Crown className="h-3 w-3" />
                            <span>
                              {isZh ? "置顶加速 · $29" : "Boost · $29"}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                    {product.forSale && (
                      <div className="grid gap-2.5 sm:grid-cols-4">
                        <input
                          type="text"
                          value={product.askingPrice || ""}
                          onChange={(e) =>
                            updateProduct(product.id, {
                              askingPrice: e.target.value,
                            })
                          }
                          placeholder={
                            isZh
                              ? "期望报价，如 $35k (3.2x ARR)"
                              : "Asking price, e.g. $35k"
                          }
                          className="h-8 rounded-xl border border-amber-500/30 bg-black/50 px-3 font-mono text-xs text-amber-200 placeholder:text-zinc-500 focus:outline-none sm:col-span-2"
                        />
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={product.profitMargin ?? ""}
                          onChange={(e) =>
                            updateProduct(product.id, {
                              profitMargin: e.target.value
                                ? Number(e.target.value)
                                : undefined,
                            })
                          }
                          placeholder={isZh ? "净利润率 % (如 88)" : "Profit Margin % (88)"}
                          className="h-8 rounded-xl border border-white/10 bg-black/50 px-3 font-mono text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none"
                        />
                        <input
                          type="number"
                          min={0}
                          value={product.monthlyVisitors ?? ""}
                          onChange={(e) =>
                            updateProduct(product.id, {
                              monthlyVisitors: e.target.value
                                ? Number(e.target.value)
                                : undefined,
                            })
                          }
                          placeholder={isZh ? "月独立访客 (如 12000)" : "Monthly Visitors"}
                          className="h-8 rounded-xl border border-white/10 bg-black/50 px-3 font-mono text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={product.handoverNotes || ""}
                          onChange={(e) =>
                            updateProduct(product.id, {
                              handoverNotes: e.target.value,
                            })
                          }
                          placeholder={
                            isZh
                              ? "交接资产说明（域名、GitHub 源码、Stripe 账户、14 天交接支持...）"
                              : "Handover assets (domain, repo, Stripe/Creem transfer, 14-day support...)"
                          }
                          className="h-8 rounded-xl border border-white/10 bg-black/50 px-3 text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none sm:col-span-4"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Graveyard Post-mortem Lesson */}
                {product.status === "graveyard" && (
                  <div className="sm:col-span-12">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      {isZh
                        ? "项目墓地复盘（最值钱的教训）"
                        : "Graveyard Post-Mortem Lesson"}
                    </label>
                    <input
                      type="text"
                      value={
                        isZh
                          ? product.lesson?.zh || product.lesson?.en || ""
                          : product.lesson?.en || ""
                      }
                      onChange={(e) =>
                        updateProduct(product.id, {
                          lesson: isZh
                            ? {
                                en: product.lesson?.en || e.target.value,
                                zh: e.target.value,
                              }
                            : {
                                en: e.target.value,
                                zh: product.lesson?.zh || e.target.value,
                              },
                        })
                      }
                      placeholder={
                        isZh
                          ? "例如：太晚做分发验证，写了 3 个月代码没人买单..."
                          : "e.g., Built for 3 months before talking to paying customers..."
                      }
                      className="mt-1 h-9 w-full rounded-xl border border-white/10 bg-black/40 px-3 text-xs text-zinc-200"
                    />
                  </div>
                )}
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={addProduct}
            className="inline-flex h-11 items-center gap-2 rounded-2xl border border-dashed border-white/20 bg-white/[0.02] px-5 text-xs font-semibold text-zinc-300 hover:border-emerald-500/50 hover:text-emerald-300"
          >
            <Plus className="h-4 w-4" />
            <span>{dict.dashboard.addProduct}</span>
          </button>
        </div>
      )}
          </div>
          <LiveCardPreview
            profile={deferredProfile}
            isZh={isZh}
            privateMode={privateMode}
            shipModeEnabled={shipModeEnabled}
            activePlatforms={activePlatforms}
            showGithubHeatmap={showGithubHeatmap}
            isDirty={isDirty}
          />
        </div>
      )}

      {/* Tab 2: Proof & Trophies (Launch Trophies + GitHub Heatmap + Revenue Verification; Ownership Claim hidden unless opened from Settings or ?claim=) */}
      {activeTab === "verify" && (
        <div className="mt-6 space-y-5">
          {/* Ownership Claim Verification Card (shown only when claiming or opened from Settings) */}
          {claimInfo && (showClaimCard || Boolean(claimParam)) && (
            <form
              onSubmit={handleVerifyClaim}
              className="rounded-3xl border border-emerald-500/25 bg-[#0B0B0F] p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <BadgeCheck className="h-5 w-5 text-emerald-400" />
                    <h2>
                      {claimInfo.isCurated
                        ? isZh
                          ? `认领名人堂主页：/${claimParam || profile.username}`
                          : `Claim Curated Profile: /${claimParam || profile.username}`
                        : isZh
                          ? "主页所有权验证（选填 · 点亮本人认证标）"
                          : "Profile Ownership Verification (Optional)"}
                    </h2>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                    {isZh
                      ? "仅在需要「本人已认证」徽章或认领已有主页时填写，不验证不影响正常使用。"
                      : "Optional — only needed for a Verified Owner badge or claiming an existing curated page."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(
                      claimMethod === "meta_tag"
                        ? claimInfo.metaTag
                        : claimInfo.token
                    );
                    setCopiedToken(true);
                    setTimeout(() => setCopiedToken(false), 1800);
                  }}
                  aria-label="Copy verification code"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 font-mono text-[11px] font-semibold text-emerald-300 hover:bg-white/10"
                >
                  {copiedToken ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {copiedToken
                      ? isZh
                        ? "已复制"
                        : "Copied"
                      : claimInfo.token}
                  </span>
                </button>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {(
                  [
                    [
                      "meta_tag",
                      isZh ? "网站 Meta 标签（自动即时）" : "Website Meta Tag",
                    ],
                    [
                      "github_bio",
                      isZh ? "GitHub 简介（自动即时）" : "GitHub Bio",
                    ],
                    ["x_bio", isZh ? "X (Twitter) 简介" : "X (Twitter) Bio"],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setClaimMethod(m)}
                    className={cn(
                      "rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors",
                      claimMethod === m
                        ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                        : "border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white"
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="mt-3 rounded-xl border border-white/10 bg-black/60 p-3 font-mono text-[11px] text-emerald-300/90 overflow-x-auto">
                {claimMethod === "meta_tag"
                  ? claimInfo.metaTag
                  : claimInfo.bioSnippet}
              </div>

              <ol className="mt-3 space-y-1 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5 text-[11px] leading-relaxed text-zinc-400">
                {claimMethod === "github_bio" ? (
                  <>
                    <li>
                      <strong className="text-zinc-200">{isZh ? "第 1 步：" : "Step 1: "}</strong>
                      {isZh
                        ? "点右上角按钮复制验证码（或复制 indiehackers.cv/你的用户名）。"
                        : "Copy the verification token above."}
                    </li>
                    <li>
                      <strong className="text-zinc-200">{isZh ? "第 2 步：" : "Step 2: "}</strong>
                      {isZh ? "打开 " : "Open "}
                      <a
                        href="https://github.com/settings/profile"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-emerald-400 underline hover:text-emerald-300"
                      >
                        github.com/settings/profile
                      </a>
                      {isZh
                        ? "，贴进 Bio（简介）或 URL（个人网站）栏并保存（验证完可删掉）。"
                        : ", paste into your Bio or URL field and save (safe to remove afterward)."}
                    </li>
                    <li>
                      <strong className="text-zinc-200">{isZh ? "第 3 步：" : "Step 3: "}</strong>
                      {isZh
                        ? "在下方输入你的 GitHub 用户名，点击「立即验证所有权」。"
                        : "Enter your GitHub username below and click Verify Ownership."}
                    </li>
                  </>
                ) : claimMethod === "meta_tag" ? (
                  <>
                    <li>
                      <strong className="text-zinc-200">{isZh ? "第 1 步：" : "Step 1: "}</strong>
                      {isZh
                        ? "复制上方 <meta> 标签，放到你官网首页 HTML 的 <head> 里并部署上线。"
                        : "Paste the <meta> tag above into your homepage <head> and deploy."}
                    </li>
                    <li>
                      <strong className="text-zinc-200">{isZh ? "第 2 步：" : "Step 2: "}</strong>
                      {isZh
                        ? "在下方输入你的网站首页地址（如 https://yourdomain.com），点击验证。"
                        : "Enter your homepage URL below and click Verify Ownership."}
                    </li>
                  </>
                ) : (
                  <li>
                    <strong className="text-zinc-200">{isZh ? "操作说明：" : "How to verify: "}</strong>
                    {isZh
                      ? "把上方链接或验证码放进你的 X (Twitter) 个人简介后点击验证即可。"
                      : "Add the snippet above to your X (Twitter) bio and click Verify Ownership."}
                  </li>
                )}
              </ol>

              <div className="mt-3.5">
                {claimMethod !== "x_bio" && (
                  <label className="mb-1.5 block font-mono text-[11px] font-semibold text-zinc-300">
                    {claimMethod === "meta_tag"
                      ? isZh
                        ? "你的官网首页地址"
                        : "Your Website Homepage URL"
                      : isZh
                        ? "你的 GitHub 用户名（不要填网址，只需用户名）"
                        : "Your GitHub Username (handle only)"}
                  </label>
                )}
                <div className="flex flex-col gap-3 sm:flex-row">
                  {claimMethod === "meta_tag" && (
                    <input
                      type="url"
                      value={claimTargetUrl}
                      onChange={(e) => setClaimTargetUrl(e.target.value)}
                      placeholder="https://yourdomain.com"
                      className="h-10 flex-1 rounded-xl border border-white/10 bg-black/50 px-3 font-mono text-xs text-zinc-100 focus:border-emerald-500/50 focus:outline-none"
                    />
                  )}
                  {claimMethod === "github_bio" && (
                    <input
                      type="text"
                      value={claimGithub}
                      onChange={(e) => setClaimGithub(e.target.value)}
                      placeholder="例如：Talljack"
                      className="h-10 flex-1 rounded-xl border border-white/10 bg-black/50 px-3 font-mono text-xs text-zinc-100 focus:border-emerald-500/50 focus:outline-none"
                    />
                  )}
                  <button
                    type="submit"
                    disabled={claimLoading}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 text-xs font-bold text-zinc-950 hover:bg-emerald-300 disabled:opacity-50"
                  >
                    {claimLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ShieldCheck className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {isZh ? "立即验证所有权" : "Verify Ownership"}
                    </span>
                  </button>
                </div>
              </div>

              {claimMsg && (
                <div
                  className={cn(
                    "mt-3 rounded-xl px-3.5 py-2.5 text-xs font-medium",
                    claimMsg.type === "ok"
                      ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                      : "border border-amber-500/30 bg-amber-500/10 text-amber-200"
                  )}
                >
                  {claimMsg.text}
                </div>
              )}
            </form>
          )}

          <LaunchTrophiesStudio isZh={isZh} />

          <div className="space-y-5">
          <form
            onSubmit={handleVerifyStripe}
            className="rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <ShieldCheck className="h-5 w-5 text-emerald-400" />
                  <h2>
                    {isZh
                      ? "收入验真（选填 · 已有真实收入再接入）"
                      : "Revenue Verification (Optional · Connect When Earning)"}
                  </h2>
                </div>
                <p className="mt-1 text-xs text-zinc-400">
                  {isZh
                    ? "支持 Stripe / Lemon Squeezy / Polar / Paddle / RevenueCat / Creem 只读 Key，不存账单明细。"
                    : "Supports read-only keys for Stripe, Lemon Squeezy, Polar, Paddle, RevenueCat & Creem."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRevenueVerify((v) => !v)}
                className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 text-xs font-semibold text-zinc-200 transition-colors hover:border-emerald-500/40 hover:text-white"
              >
                <span>
                  {showRevenueVerify
                    ? isZh
                      ? "收起"
                      : "Collapse"
                    : isZh
                      ? "展开接入 Key"
                      : "Connect Key"}
                </span>
                {showRevenueVerify ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            {showRevenueVerify && (
            <div>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {(
                [
                  ["stripe", "Stripe"],
                  ["lemonsqueezy", "Lemon Squeezy"],
                  ["polar", "Polar.sh"],
                  ["paddle", "Paddle"],
                  ["revenuecat", "RevenueCat"],
                  ["creem", "Creem.io"],
                ] as const
              ).map(([prov, label]) => (
                <button
                  key={prov}
                  type="button"
                  onClick={() => {
                    setStripeProvider(prov);
                    setStripeKey("");
                    setStripeMsg(null);
                  }}
                  className={cn(
                    "rounded-xl border px-3 py-1 text-[11px] font-semibold transition-colors",
                    stripeProvider === prov
                      ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                      : "border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            <p className="mt-2.5 text-xs leading-relaxed text-zinc-400">
              {stripeProvider === "stripe"
                ? dict.dashboard.stripeDesc
                : stripeProvider === "lemonsqueezy"
                  ? isZh
                    ? "粘贴 Lemon Squeezy 只读 API Key，服务端自动汇总活跃订阅 MRR（覆盖常见出海 MoR 收款）。"
                    : "Paste your Lemon Squeezy API key to verify active subscription MRR server-side."
                  : stripeProvider === "polar"
                    ? isZh
                      ? "粘贴含 subscriptions:read 权限的 Polar.sh Access Token，自动同步真实月经常性收入。"
                      : "Paste a Polar.sh Organization Access Token (subscriptions:read) to sync active MRR."
                    : stripeProvider === "paddle"
                      ? isZh
                        ? "粘贴 Paddle Billing 只读 API Key (pdl_live_...)，自动计算活跃订阅 MRR。"
                        : "Paste a read-only Paddle Billing API key (pdl_live_...) to verify active subscriptions MRR."
                      : stripeProvider === "revenuecat"
                        ? isZh
                          ? "粘贴 RevenueCat v2 只读密钥 (sk_...)，专为 iOS / Android 独立 App 开发者核验真实订阅 MRR。"
                          : "Paste a RevenueCat v2 read-only API key (sk_...) to verify mobile app MRR."
                        : isZh
                          ? "粘贴 Creem.io 只读 API Key (creem_...)，专为出海独立开发者与 AI SaaS 核验真实活跃订阅 MRR。"
                          : "Paste a Creem.io read-only API key (creem_...) to verify active subscription MRR."}
            </p>

            <div className="mt-4 space-y-3">
              <input
                type="password"
                value={stripeKey}
                onChange={(e) => setStripeKey(e.target.value)}
                placeholder={
                  stripeProvider === "stripe"
                    ? "rk_live_..."
                    : stripeProvider === "lemonsqueezy"
                      ? "eyJ0eXAiOiJKV1Qi..."
                      : stripeProvider === "polar"
                        ? "polar_oat_..."
                        : stripeProvider === "paddle"
                          ? "pdl_live_..."
                          : stripeProvider === "revenuecat"
                            ? "sk_..."
                            : "creem_..."
                }
                className="h-10 w-full rounded-xl border border-white/10 bg-black/50 px-3 font-mono text-xs text-zinc-100 focus:border-emerald-500/50 focus:outline-none"
              />
              {stripeProvider === "stripe" && (
                <label
                  className={cn(
                    "flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2 text-[11px] text-zinc-300",
                    isPro ? "cursor-pointer" : "opacity-60"
                  )}
                >
                  <input
                    type="checkbox"
                    disabled={!isPro}
                    checked={isPro && saveStripeAutoSync}
                    onChange={(e) => setSaveStripeAutoSync(e.target.checked)}
                    className="h-3.5 w-3.5 accent-emerald-400"
                  />
                  <span>
                    {isZh
                      ? isPro
                        ? "AES-256 加密托管只读 Key，每周五自动同步最新 MRR 与净增量（Pro）"
                        : "升级 Pro 可加密托管只读 Key，实现每周五全自动拉取最新 MRR 增量"
                      : isPro
                        ? "AES-256 vault read-only key for automatic Friday MRR delta sync (Pro)"
                        : "Upgrade to Pro for encrypted weekly auto-sync of real MRR deltas"}
                  </span>
                </label>
              )}
              <button
                type="submit"
                disabled={stripeLoading || !stripeKey.trim()}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-400 px-4 text-xs font-bold text-zinc-950 hover:bg-emerald-300 disabled:opacity-50"
              >
                {stripeLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <BadgeCheck className="h-3.5 w-3.5" />
                )}
                <span>{dict.dashboard.verifyStripeBtn}</span>
              </button>
            </div>

            {stripeMsg && (
              <div
                className={cn(
                  "mt-4 rounded-xl px-3.5 py-2.5 text-xs font-medium",
                  stripeMsg.type === "ok"
                    ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                    : "border border-red-500/30 bg-red-500/10 text-red-300"
                )}
              >
                {stripeMsg.text}
              </div>
            )}
            </div>
            )}
          </form>

          {!activePlatforms.includes("github") ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-white/[0.08] bg-[#0B0B0F] px-6 py-4">
              <div className="flex items-center gap-2.5">
                <GitCommitHorizontal className="h-4 w-4 text-zinc-500" />
                <span className="text-xs font-semibold text-zinc-400">
                  {isZh
                    ? "当前未启用 GitHub 阵地（如需展示 26 周代码热力图，可随时开启）"
                    : "GitHub platform is turned off (enable anytime to display your 26-week code heatmap)"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next: MakerPlatform[] = [...activePlatformsRef.current, "github"];
                  activePlatformsRef.current = next;
                  setActivePlatforms(next);
                  setShowGithubHeatmap(true);
                  void handleSaveProfilePreferences({
                    activePlatforms: next,
                    showGithubHeatmap: true,
                  });
                }}
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{isZh ? "启用 GitHub 阵地" : "Enable GitHub"}</span>
              </button>
            </div>
          ) : (
          <form
            onSubmit={handleSyncGithub}
            className="rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-6"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <GitCommitHorizontal className="h-5 w-5 text-cyan-400" />
              <h2>{dict.dashboard.githubTitle}</h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-zinc-400">
              {dict.dashboard.githubDesc}
            </p>

            <div className="mt-4 space-y-3">
              <input
                type="text"
                value={githubInput}
                onChange={(e) => setGithubInput(e.target.value)}
                placeholder="levelsio"
                className="h-10 w-full rounded-xl border border-white/10 bg-black/50 px-3 font-mono text-xs text-zinc-100 focus:border-emerald-500/50 focus:outline-none"
              />
              <button
                type="submit"
                disabled={githubLoading || !githubInput.trim()}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 text-xs font-semibold text-white hover:bg-white/15 disabled:opacity-50"
              >
                {githubLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <GitCommitHorizontal className="h-3.5 w-3.5" />
                )}
                <span>{dict.dashboard.syncGithubBtn}</span>
              </button>
            </div>

            {githubMsg && (
              <div
                className={cn(
                  "mt-4 rounded-xl px-3.5 py-2.5 text-xs font-medium",
                  githubMsg.type === "ok"
                    ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                    : "border border-red-500/30 bg-red-500/10 text-red-300"
                )}
              >
                {githubMsg.text}
              </div>
            )}

            {(profile.githubHandle || githubMsg?.type === "ok") && profile.username && (
              <div className="mt-4 space-y-2.5 border-t border-white/[0.06] pt-4">
                <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#09090d]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/badge/${encodeURIComponent(profile.username)}/heatmap?v=${githubPreviewVer}`}
                    alt={`@${profile.githubHandle || profile.username} GitHub Proof-of-Work Heatmap`}
                    className="h-auto w-full"
                    loading="lazy"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/${profile.username}`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-400 px-3 text-xs font-bold text-zinc-950 transition-colors hover:bg-emerald-300"
                  >
                    <span>{isZh ? "去主页看效果" : "View on My Page"}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={async () => {
                      const md = `[![GitHub Proof-of-Work](https://indiehackers.cv/api/badge/${encodeURIComponent(profile.username)}/heatmap)](https://indiehackers.cv/${encodeURIComponent(profile.username)})`;
                      await navigator.clipboard?.writeText(md);
                      setCopiedHeatmapMd(true);
                      setTimeout(() => setCopiedHeatmapMd(false), 1800);
                    }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-3 text-xs font-semibold text-zinc-200 transition-colors hover:bg-white/10"
                  >
                    {copiedHeatmapMd ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        <span>{isZh ? "已复制 README 代码" : "Copied Markdown"}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>{isZh ? "复制 GitHub README 嵌入代码" : "Copy README Embed"}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </form>
          )}
          </div>
        </div>
      )}

      {/* Tab 3.2: Friday Auto-Digest Machine */}
      {activeTab === "digest" && (
        <WeeklyDigestStudio
          profile={profile}
          isZh={isZh}
          userEmail={userEmail}
          onUpdateProfile={(patch) =>
            setProfile((prev) => ({ ...prev, ...patch }))
          }
        />
      )}

      {/* Tab 3.3: AI Founder Story & Project Curator (Admin Only) */}
      {activeTab === "curate" && isAdmin && (
        <StoryCuratorStudio isZh={isZh} userEmail={userEmail} />
      )}

      {/* Tab 3.5: Business Inquiries Inbox */}
      {activeTab === "inbox" && (
        <div className="mt-6 rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Inbox className="h-5 w-5 text-emerald-400" />
                <h2>
                  {isZh
                    ? "商机与合作收件箱（接单 / 收购 / 赞助）"
                    : "Business Leads & Inquiries Inbox"}
                </h2>
              </div>
              <p className="mt-1 text-xs text-zinc-400">
                {isZh
                  ? "访客在你的公开 CV 页点击邮件或「收购询价」发送的商机，会直接汇集到这里。"
                  : "Direct Hire, Acquire, Sponsor, and Collaboration leads sent from your public Bento CV."}
              </p>
            </div>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[11px] text-zinc-300">
              {inquiries.length} {isZh ? "条线索" : "leads"}
            </span>
          </div>

          {!userEmail ? (
            <div className="mt-6 rounded-2xl border border-amber-500/25 bg-amber-500/10 p-4 text-xs text-amber-200">
              {isZh
                ? "请先登录并发布你的 CV，即可在此实时接收合作与收购线索。"
                : "Sign in and publish your CV to receive and manage incoming business leads here."}
            </div>
          ) : inquiriesLoading ? (
            <div className="mt-8 flex items-center justify-center gap-2 py-8 text-xs text-zinc-400">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
              <span>{isZh ? "正在加载线索..." : "Loading leads..."}</span>
            </div>
          ) : inquiries.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-white/15 bg-black/30 p-8 text-center">
              <Mail className="mx-auto h-7 w-7 text-zinc-600" />
              <p className="mt-2.5 text-sm font-semibold text-zinc-300">
                {isZh ? "暂时还没有收到商机留言" : "No inquiries received yet"}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {isZh
                  ? "把状态设为「接单 / 待售 / 招赞助」，并把你的 indiehackers.cv 链接挂到 X 简介里即可开始获客。"
                  : "Set your status to Open to Work / Acquire / Sponsors and link your CV in your X bio."}
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {inquiries.map((inq) => {
                const intentStyle =
                  inq.intent === "acquire"
                    ? "border-amber-500/35 bg-amber-500/15 text-amber-300"
                    : inq.intent === "hire"
                      ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-300"
                      : inq.intent === "sponsor"
                        ? "border-purple-500/35 bg-purple-500/15 text-purple-300"
                        : "border-cyan-500/35 bg-cyan-500/15 text-cyan-300";
                const intentLabel =
                  inq.intent === "acquire"
                    ? isZh
                      ? "项目收购"
                      : "Acquire"
                    : inq.intent === "hire"
                      ? isZh
                        ? "外包/招聘"
                        : "Hire"
                      : inq.intent === "sponsor"
                        ? isZh
                          ? "品牌赞助"
                          : "Sponsor"
                        : isZh
                          ? "联创合作"
                          : "Collab";
                return (
                  <div
                    key={inq.id}
                    className={cn(
                      "rounded-2xl border p-4 transition-colors",
                      inq.status === "archived"
                        ? "border-white/[0.05] bg-black/20 opacity-60"
                        : "border-white/10 bg-black/40"
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            "rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase",
                            intentStyle
                          )}
                        >
                          {intentLabel}
                        </span>
                        <span className="text-sm font-bold text-white">
                          {inq.sender_name}
                        </span>
                        <span className="font-mono text-xs text-zinc-400">
                          {inq.sender_email}
                        </span>
                        {inq.budget && (
                          <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-300">
                            {inq.budget}
                          </span>
                        )}
                        {inq.product_name && (
                          <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-300">
                            {inq.product_name}
                          </span>
                        )}
                        {inq.nda_accepted && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                            <ShieldCheck className="h-3 w-3" />
                            NDA Signed
                          </span>
                        )}
                        {inq.funding_type && (
                          <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-zinc-300">
                            {inq.funding_type}
                          </span>
                        )}
                        {inq.buyer_social && (
                          <a
                            href={
                              inq.buyer_social.startsWith("http")
                                ? inq.buyer_social
                                : `https://${inq.buyer_social}`
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] text-cyan-300 hover:bg-cyan-500/20"
                          >
                            <span>Buyer Profile</span>
                            <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <a
                          href={`mailto:${inq.sender_email}?subject=${encodeURIComponent(
                            `Re: indiehackers.cv/${profile.username} (${intentLabel})`
                          )}`}
                          onClick={() =>
                            handleUpdateInquiryStatus(inq.id, "replied")
                          }
                          aria-label={isZh ? "邮件回复" : "Reply by email"}
                          title={isZh ? "邮件回复" : "Reply by email"}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                        >
                          <Mail className="h-3.5 w-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateInquiryStatus(
                              inq.id,
                              inq.status === "archived" ? "new" : "archived"
                            )
                          }
                          aria-label={
                            inq.status === "archived"
                              ? isZh
                                ? "取消归档"
                                : "Unarchive"
                              : isZh
                                ? "归档"
                                : "Archive"
                          }
                          title={
                            inq.status === "archived"
                              ? isZh
                                ? "取消归档"
                                : "Unarchive"
                              : isZh
                                ? "归档"
                                : "Archive"
                          }
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-white"
                        >
                          <Archive className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="mt-2.5 whitespace-pre-wrap text-xs leading-relaxed text-zinc-300">
                      {inq.message}
                    </p>
                    <div className="mt-2.5 flex items-center justify-between font-mono text-[10px] text-zinc-500">
                      <span>
                        {new Date(inq.created_at).toLocaleString()}
                      </span>
                      <span className="uppercase">{inq.status}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Lightweight Profile Analytics */}
      {activeTab === "analytics" && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-6">
            <div>
              <div className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-emerald-400" />
                <h2 className="text-base font-bold text-white">
                  {isZh
                    ? `近 7 天主页访客与产品转化 (/${profile.username})`
                    : `7-Day Profile Analytics (/${profile.username})`}
                </h2>
              </div>
              <p className="mt-1 text-xs text-zinc-400">
                {analytics?.source === "supabase"
                  ? isZh
                    ? "实时云端统计（Supabase）"
                    : "Live cloud analytics (Supabase)"
                  : isZh
                    ? "本地浏览器实时统计模式 — 打开你的主页并点击产品链接即可看到数据实时增长。"
                    : "Local real-time preview mode — open your live CV and click product links to watch metrics update instantly."}
              </p>
            </div>
            <Link
              href={`/${profile.username}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
            >
              <span>{isZh ? "打开主页触发统计" : "Visit Live CV"}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>

          {analyticsLoading ? (
            <div className="flex h-40 items-center justify-center rounded-3xl border border-white/[0.08] bg-[#0B0B0F]">
              <Loader2 className="h-5 w-5 animate-spin text-emerald-400" />
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-4">
                {[
                  {
                    label: isZh ? "7 天浏览量" : "7d Views",
                    value: String(analytics?.views7d ?? 0),
                    icon: Eye,
                    accent: "text-emerald-400",
                  },
                  {
                    label: isZh ? "产品外链点击" : "Product Clicks",
                    value: String(analytics?.productClicks7d ?? 0),
                    icon: MousePointerClick,
                    accent: "text-cyan-400",
                  },
                  {
                    label: isZh ? "产品点击率 (CTR)" : "Click-Through Rate",
                    value: `${analytics?.ctr ?? 0}%`,
                    icon: BarChart3,
                    accent: "text-amber-400",
                  },
                  {
                    label: isZh ? "分享 / 复制次数" : "Share Actions",
                    value: String(analytics?.shareClicks7d ?? 0),
                    icon: Share2,
                    accent: "text-purple-400",
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-white/[0.08] bg-[#0B0B0F] p-5"
                  >
                    <div className="flex items-center justify-between text-xs text-zinc-400">
                      <span>{stat.label}</span>
                      <stat.icon className={cn("h-4 w-4", stat.accent)} />
                    </div>
                    <div className="mt-2 font-mono text-2xl font-extrabold text-white">
                      {stat.value}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid gap-5 md:grid-cols-12">
                {/* 7-Day Activity Bar Chart */}
                <div className="rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-6 md:col-span-7">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                      {isZh ? "每日浏览与点击趋势" : "Daily Views & Clicks"}
                    </h3>
                    <div className="flex items-center gap-3 font-mono text-[10px] text-zinc-400">
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2 w-2 rounded-sm bg-emerald-400" />
                        Views
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2 w-2 rounded-sm bg-cyan-400" />
                        Clicks
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 grid h-36 grid-cols-7 items-end gap-2">
                    {(analytics?.daily ?? []).map((day) => {
                      const maxVal = Math.max(
                        1,
                        ...(analytics?.daily ?? []).map((d) =>
                          Math.max(d.views, d.clicks)
                        )
                      );
                      const vPct = Math.round((day.views / maxVal) * 100);
                      const cPct = Math.round((day.clicks / maxVal) * 100);
                      return (
                        <div
                          key={day.date}
                          className="flex h-full flex-col items-center justify-end gap-1.5"
                        >
                          <div className="flex h-24 w-full items-end justify-center gap-1">
                            <div
                              title={`${day.date}: ${day.views} views`}
                              style={{ height: `${Math.max(6, vPct)}%` }}
                              className="w-3 rounded-t-md bg-emerald-400/85 transition-all"
                            />
                            <div
                              title={`${day.date}: ${day.clicks} clicks`}
                              style={{ height: `${Math.max(4, cPct)}%` }}
                              className="w-3 rounded-t-md bg-cyan-400/85 transition-all"
                            />
                          </div>
                          <span className="font-mono text-[10px] text-zinc-500">
                            {day.date}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Top Clicked Products */}
                <div className="rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-6 md:col-span-5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                    {isZh ? "最受关注的产品链接" : "Top Clicked Products"}
                  </h3>
                  {analytics && analytics.topProducts.length > 0 ? (
                    <div className="mt-4 space-y-2.5">
                      {analytics.topProducts.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5"
                        >
                          <span className="truncate text-xs font-semibold text-zinc-200">
                            {item.label}
                          </span>
                          <span className="font-mono text-xs font-bold text-emerald-400">
                            {item.clicks} {isZh ? "次点击" : "clicks"}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-4 text-xs leading-relaxed text-zinc-500">
                      {isZh
                        ? "暂无产品点击记录。去你的公开 CV 页面点一下产品外链，这里会立刻统计出转化排行。"
                        : "No product clicks recorded yet. Visit your live CV and click a product link to see outbound click rankings here."}
                    </p>
                  )}
                </div>

                {/* Referrer Traffic Attribution */}
                <div className="rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-6 md:col-span-6">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                    {isZh ? "流量来源归因（近 7 天）" : "Traffic Sources & Referrers (7d)"}
                  </h3>
                  {analytics && analytics.topReferrers && analytics.topReferrers.length > 0 ? (
                    <div className="mt-4 space-y-2.5">
                      {analytics.topReferrers.map((ref) => (
                        <div key={ref.source} className="space-y-1">
                          <div className="flex items-center justify-between font-mono text-xs">
                            <span className="truncate text-zinc-200">{ref.source}</span>
                            <span className="text-emerald-400">
                              {ref.views} ({ref.pct}%)
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                            <div
                              className="h-full rounded-full bg-emerald-400"
                              style={{ width: `${Math.max(4, ref.pct)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-4 text-xs leading-relaxed text-zinc-500">
                      {isZh
                        ? "把主页链接或 SVG 勋章挂到 X / GitHub / 官网后，这里会自动归因统计每个渠道带来的真实浏览量。"
                        : "Share your CV link, GitHub badge, or widget to see channel-by-channel traffic attribution here."}
                    </p>
                  )}
                </div>

                {/* Early-Access Waitlist Manager */}
                <div className="rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-6 md:col-span-6">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                      {isZh
                        ? `早鸟 Waitlist 名单（${waitlistEntries.length}）`
                        : `Early-Access Waitlist (${waitlistEntries.length})`}
                    </h3>
                    <div className="flex items-center gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-zinc-300">
                        <input
                          type="checkbox"
                          checked={waitlistEnabled}
                          disabled={waitlistSaving}
                          onChange={(e) => {
                            const next = e.target.checked;
                            setWaitlistEnabled(next);
                            handleSaveWaitlistSettings(next, waitlistHeadline);
                          }}
                          className="h-3.5 w-3.5 accent-emerald-400"
                        />
                        <span>{isZh ? "主页展示" : "Show on CV"}</span>
                      </label>
                      {waitlistEntries.length > 0 && (
                        <button
                          type="button"
                          onClick={handleExportWaitlistCsv}
                          className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-[10px] font-semibold text-emerald-300 hover:bg-white/10"
                        >
                          CSV
                        </button>
                      )}
                    </div>
                  </div>
                  {waitlistEntries.length > 0 ? (
                    <div className="mt-3 max-h-40 space-y-1.5 overflow-y-auto pr-1">
                      {waitlistEntries.slice(0, 20).map((entry) => (
                        <div
                          key={entry.email}
                          className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2 font-mono text-[11px]"
                        >
                          <span className="truncate text-zinc-200">{entry.email}</span>
                          <span className="shrink-0 text-zinc-500">
                            {entry.createdAt.slice(0, 10)}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 text-xs leading-relaxed text-zinc-500">
                      {isZh
                        ? "开启后，你的公开 CV 页会自动挂载早鸟邮箱收集框，特别适合正在打造 MVP 的 $0 MRR 阶段积累首批种子用户。"
                        : "When enabled, your public CV includes an early-access waitlist form — ideal for $0 MRR builders gathering first seed users."}
                    </p>
                  )}
                </div>

                {/* $0 Ship Mode + Context-Aware AI Agent Drawer + Zero-DM Cross-Promo */}
                <div className="rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-6 md:col-span-12">
                  <div className="flex flex-col justify-between gap-4 border-b border-white/[0.06] pb-4 sm:flex-row sm:items-center">
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                        {isZh
                          ? "增长驾驶舱 · $0 交付模式 / AI 诊断 / 零私信认证互推"
                          : "Growth Controls · $0 Ship Mode / AI Diagnosis / Cross-Promo"}
                      </h3>
                      <p className="mt-1 text-xs text-zinc-400">
                        {isZh
                          ? "按当前阶段一键切换履历展示重点，或用宽屏 AI Agent 直接诊断本周获客动作。"
                          : "Tailor your CV for $0 shipping or $100+ verified cross-promo, or run a context-aware AI growth diagnosis."}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleOpenDashboardAgent}
                      className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-400 px-4 font-mono text-xs font-bold text-zinc-950 transition-colors hover:bg-emerald-300"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>
                        {isZh ? "AI 诊断本周 3 个获客动作" : "AI Weekly Growth Diagnosis"}
                      </span>
                    </button>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {/* $0 Ship-Streak Mode Toggle */}
                    <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <div className="text-xs font-bold text-zinc-100">
                            {isZh ? "🔥 $0 新手交付模式（Ship Mode）" : "🔥 $0 Ship-Streak Mode"}
                          </div>
                          <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
                            {isZh
                              ? "开启后公开 CV 页隐藏 $0 MRR，改为置顶展示连续交付周数、作品集与 Waitlist 预约名单。"
                              : "Hides $0 MRR on your public CV and highlights your shipping streak, portfolio, and early-access waitlist."}
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={shipModeEnabled}
                          disabled={prefsSaving}
                          onChange={(e) => {
                            const next = e.target.checked;
                            setShipModeEnabled(next);
                            void handleSaveProfilePreferences({ shipModeEnabled: next });
                          }}
                          aria-label={isZh ? "开启 $0 新手交付模式" : "Enable $0 Ship Mode"}
                          className="h-4 w-4 shrink-0 accent-cyan-400"
                        />
                      </div>
                    </div>

                    {/* Zero-DM Verified Cross-Promo */}
                    <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 text-xs font-bold text-zinc-100">
                            <span>
                              {isZh ? "🤝 零私信认证互推（DoFollow）" : "🤝 Zero-DM Cross-Promo (DoFollow)"}
                            </span>
                            {!crossPromoEligible && (
                              <span className="rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[9px] text-amber-300">
                                {isZh ? "验真 ≥ $100 或 Pro" : "Verified >= $100 or Pro"}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
                            {isZh
                              ? "不走站内私信，留 X 账号或邮箱外链，与同量级验真开发者互换友链/周刊推荐位。"
                              : "No in-app spam DMs — list your X handle or email and showcase DoFollow indie partners."}
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={crossPromoEnabled}
                          disabled={prefsSaving || !crossPromoEligible}
                          onChange={(e) => {
                            const next = e.target.checked;
                            setCrossPromoEnabled(next);
                            void handleSaveProfilePreferences({
                              crossPromoEnabled: next,
                              crossPromoContact,
                              crossPromoPartners,
                            });
                          }}
                          aria-label={isZh ? "开启认证互推" : "Enable Cross-Promo"}
                          className="h-4 w-4 shrink-0 accent-cyan-400 disabled:opacity-40"
                        />
                      </div>

                      {crossPromoEnabled && crossPromoEligible && (
                        <div className="mt-3 space-y-2 border-t border-white/[0.06] pt-3">
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={crossPromoContact}
                              onChange={(e) => setCrossPromoContact(e.target.value)}
                              placeholder={
                                isZh ? "互推联系 X @handle 或邮箱" : "X @handle or email for swaps"
                              }
                              className="h-8 min-w-0 flex-1 rounded-lg border border-white/10 bg-black/50 px-2.5 text-[11px] text-zinc-200 placeholder:text-zinc-500 focus:border-cyan-400/50 focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={prefsSaving}
                              onClick={() =>
                                void handleSaveProfilePreferences({
                                  crossPromoEnabled: true,
                                  crossPromoContact,
                                  crossPromoPartners,
                                })
                              }
                              className="h-8 rounded-lg bg-cyan-400/20 px-3 font-mono text-[10px] font-semibold text-cyan-300 hover:bg-cyan-400/30"
                            >
                              {isZh ? "保存" : "Save"}
                            </button>
                          </div>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={newPartnerName}
                              onChange={(e) => setNewPartnerName(e.target.value)}
                              placeholder={isZh ? "互推伙伴产品名" : "Partner product"}
                              className="h-8 w-32 rounded-lg border border-white/10 bg-black/50 px-2 text-[11px] text-zinc-200 placeholder:text-zinc-500 focus:outline-none"
                            />
                            <input
                              type="url"
                              value={newPartnerUrl}
                              onChange={(e) => setNewPartnerUrl(e.target.value)}
                              placeholder="https://partner.com"
                              className="h-8 min-w-0 flex-1 rounded-lg border border-white/10 bg-black/50 px-2 text-[11px] text-zinc-200 placeholder:text-zinc-500 focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={prefsSaving || !newPartnerName.trim() || !newPartnerUrl.trim()}
                              onClick={() => {
                                const next = [
                                  ...crossPromoPartners,
                                  {
                                    username: newPartnerName
                                      .trim()
                                      .toLowerCase()
                                      .replace(/[^a-z0-9]/g, "")
                                      .slice(0, 20) || "partner",
                                    name: newPartnerName.trim(),
                                    url: newPartnerUrl.trim(),
                                  },
                                ].slice(0, 6);
                                setCrossPromoPartners(next);
                                setNewPartnerName("");
                                setNewPartnerUrl("");
                                void handleSaveProfilePreferences({
                                  crossPromoEnabled: true,
                                  crossPromoContact,
                                  crossPromoPartners: next,
                                });
                              }}
                              className="h-8 rounded-lg border border-white/10 bg-white/5 px-2.5 font-mono text-[10px] font-semibold text-zinc-200 hover:bg-white/10 disabled:opacity-40"
                            >
                              +
                            </button>
                          </div>
                          {crossPromoPartners.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {crossPromoPartners.map((p, idx) => (
                                <span
                                  key={`${p.url}-${idx}`}
                                  className="inline-flex items-center gap-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] text-cyan-200"
                                >
                                  {p.name}
                                  <button
                                    type="button"
                                    aria-label="Remove partner"
                                    onClick={() => {
                                      const next = crossPromoPartners.filter((_, i) => i !== idx);
                                      setCrossPromoPartners(next);
                                      void handleSaveProfilePreferences({
                                        crossPromoEnabled: true,
                                        crossPromoContact,
                                        crossPromoPartners: next,
                                      });
                                    }}
                                    className="text-cyan-400 hover:text-white"
                                  >
                                    ×
                                  </button>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  {prefsMsg && (
                    <div className="mt-2 font-mono text-[11px] text-emerald-400">
                      {prefsMsg}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Tab 4: X Share Card */}
      {activeTab === "share" && (
        <div className="mt-6 rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-bold text-white">
                {dict.dashboard.xCardTitle}
              </h2>
              <p className="mt-1 text-xs text-zinc-400">
                {dict.dashboard.xCardDesc}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={copyProfileLink}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 text-xs font-semibold text-zinc-200 hover:bg-white/10"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>{isZh ? "复制主页链接" : "Copy link"}</span>
              </button>
              <a
                href={ogCardUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={markShared}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 text-xs font-semibold text-zinc-200 hover:bg-white/10"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                <span>{dict.dashboard.openImage}</span>
              </a>
              <a
                href={`/api/og/${encodeURIComponent(profile.username || "maker")}?ratio=3x4&lang=${isZh ? "zh" : "en"}`}
                download={`${profile.username || "maker"}-vertical-card.png`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={markShared}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{isZh ? "3:4 小红书/即刻竖版" : "3:4 Vertical Card"}</span>
              </a>
              <button
                type="button"
                onClick={postToX}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-400 px-4 text-xs font-bold text-zinc-950 hover:bg-emerald-300"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>{dict.dashboard.postToX}</span>
              </button>
            </div>
          </div>

          <div className="mt-5 overflow-hidden rounded-2xl border border-white/10 bg-black">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ogCardUrl}
              alt="Dynamic X share card preview"
              className="aspect-[1200/630] w-full object-cover"
            />
          </div>

          <details className="group mt-5 rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3 open:pb-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-semibold text-zinc-300 hover:text-white">
              <span>
                {isZh
                  ? "进阶：网站徽章 / 浮动挂件 / 里程碑卡片 / JSON API"
                  : "Advanced: badge, website widget, milestone cards & JSON API"}
              </span>
              <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
            </summary>
          {/* Live Embeddable SVG Badge */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3.5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-xs font-semibold text-zinc-300">
                GitHub README / Footer Badge
              </span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/badge/${encodeURIComponent(profile.username || "maker")}?mrr=${profile.totalMrr}`}
                alt="Live SVG badge preview"
                className="h-7"
              />
            </div>
            <button
              type="button"
              onClick={async () => {
                const origin = window.location.origin;
                const u = profile.username || "maker";
                const md = `[![${profile.name} on indiehackers.cv](${origin}/api/badge/${u}?mrr=${profile.totalMrr})](${origin}/${u})`;
                await navigator.clipboard.writeText(md);
                setCopiedBadge(true);
                setTimeout(() => setCopiedBadge(false), 1800);
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 font-mono text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
            >
              {copiedBadge ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <ImageIcon className="h-3.5 w-3.5" />
              )}
              <span>{copiedBadge ? "Copied Markdown!" : "Copy README Badge"}</span>
            </button>
          </div>

          {/* 1-Line Embeddable Live Proof Website Widget */}
          <div className="mt-5 rounded-2xl border border-cyan-500/25 bg-cyan-500/[0.04] p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-white">
                  {isZh
                    ? "1 行代码官网 Live Proof 悬浮挂件"
                    : "1-Line Website Live Proof Widget"}
                </h3>
                <p className="mt-1 text-xs text-zinc-400">
                  {isZh
                    ? "贴到你每个 SaaS 产品的官网 HTML 中，展示真实开发者背书并为你的产品矩阵互相导流。"
                    : "Drop one script tag into your SaaS landing page to show verified builder proof and cross-promote your CV."}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={widgetTheme}
                  onChange={(e) =>
                    setWidgetTheme(e.target.value as "dark" | "light")
                  }
                  aria-label="Widget theme"
                  className="h-8 rounded-lg border border-white/15 bg-black/60 px-2 font-mono text-[11px] text-zinc-200"
                >
                  <option value="dark">Dark</option>
                  <option value="light">Light</option>
                </select>
                <select
                  value={widgetPosition}
                  onChange={(e) =>
                    setWidgetPosition(
                      e.target.value as "bottom-right" | "bottom-left"
                    )
                  }
                  aria-label="Widget position"
                  className="h-8 rounded-lg border border-white/15 bg-black/60 px-2 font-mono text-[11px] text-zinc-200"
                >
                  <option value="bottom-right">Bottom Right</option>
                  <option value="bottom-left">Bottom Left</option>
                </select>
              </div>
            </div>

            {/* Live Visual Preview of Floating Pill */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/40 p-4">
              <div
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs shadow-lg",
                  widgetTheme === "dark"
                    ? "border-white/15 bg-[#0B0B0F] text-zinc-100"
                    : "border-zinc-200 bg-white text-zinc-900"
                )}
              >
                <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34D399]" />
                <span>
                  Built by <strong>{profile.name}</strong>
                </span>
                <span className="opacity-35">·</span>
                <span className="font-mono font-bold text-emerald-500">
                  {formatMrr(profile.totalMrr)}/mo
                </span>
                <span className="opacity-35">·</span>
                <span className="font-mono text-[11px] opacity-70">
                  {profile.products.length} shipped
                </span>
                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-400">
                  indiehackers.cv
                </span>
              </div>

              <button
                type="button"
                onClick={async () => {
                  const origin = window.location.origin;
                  const u = encodeURIComponent(profile.username || "maker");
                  const code = `<script async src="${origin}/api/widget/${u}?theme=${widgetTheme}&position=${widgetPosition}&mrr=${profile.totalMrr}&products=${profile.products.length}&name=${encodeURIComponent(profile.name)}"></script>`;
                  await navigator.clipboard.writeText(code);
                  setCopiedWidget(true);
                  setTimeout(() => setCopiedWidget(false), 1800);
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-cyan-500/35 bg-cyan-500/15 px-3 font-mono text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
              >
                {copiedWidget ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>
                  {copiedWidget
                    ? isZh
                      ? "已复制 Script！"
                      : "Copied Script!"
                    : isZh
                      ? "复制 1 行嵌入代码"
                      : "Copy 1-Line Script"}
                </span>
              </button>
            </div>
          </div>

          {/* Milestone Card Studio + AI Build-in-Public Post Generator */}
          <div className="mt-6 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.03] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-white">
                  {isZh
                    ? "🎉 里程碑海报工坊 + AI 发帖助手（X / 即刻 / 小红书）"
                    : "🎉 Milestone Card Studio + AI Build-in-Public Writer"}
                </h3>
                <p className="mt-1 text-xs text-zinc-400">
                  {isZh
                    ? "每次赚到首笔收入、MRR 破新高或发布新品，30 秒生成庆祝海报与三平台专属文案。"
                    : "Generate a crisp 1200×630 celebration card + native X, Jike, and Xiaohongshu posts in one click."}
                </p>
              </div>
              <a
                href={milestoneCardUrl}
                download={`${profile.username || "maker"}-${milestoneType}.png`}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-semibold text-zinc-200 hover:bg-white/10"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                <span>{isZh ? "下载海报 PNG" : "Download PNG"}</span>
              </a>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {(
                [
                  ["first_dollar", isZh ? "首笔 $1 收入" : "First Dollar", "$1 -> $100", "Just made my first internet dollar!"],
                  ["mrr_milestone", isZh ? "MRR 新高" : "MRR Milestone", `${formatMrr(profile.totalMrr)}/mo`, "Crossed a new monthly recurring revenue milestone!"],
                  ["new_launch", isZh ? "新品上线" : "New Launch", "SHIPPED v1.0", `Just launched ${profile.products[0]?.name || "my new product"} in public!`],
                  ["graveyard_lesson", isZh ? "关停复盘" : "Shipped & Learned", "LESSON LOG", "Shutting down an experiment & sharing 3 honest lessons."],
                ] as const
              ).map(([key, label, defaultMetric, defaultHead]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setMilestoneType(key);
                    setMilestoneMetric(defaultMetric);
                    setMilestoneHeadline(defaultHead);
                  }}
                  className={cn(
                    "rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors",
                    milestoneType === key
                      ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                      : "border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                value={milestoneMetric}
                onChange={(e) => setMilestoneMetric(e.target.value)}
                placeholder="$1,000/mo"
                className="h-9 rounded-xl border border-white/10 bg-black/50 px-3 font-mono text-xs font-bold text-emerald-300 focus:border-emerald-500/50 focus:outline-none"
              />
              <input
                type="text"
                value={milestoneHeadline}
                onChange={(e) => setMilestoneHeadline(e.target.value)}
                placeholder="Milestone headline (English for PNG)"
                className="h-9 rounded-xl border border-white/10 bg-black/50 px-3 text-xs text-zinc-100 focus:border-emerald-500/50 focus:outline-none sm:col-span-2"
              />
              <input
                type="text"
                value={milestoneSubtext}
                onChange={(e) => setMilestoneSubtext(e.target.value)}
                placeholder="Short context or takeaway"
                className="h-9 rounded-xl border border-white/10 bg-black/50 px-3 text-xs text-zinc-300 focus:border-emerald-500/50 focus:outline-none sm:col-span-2"
              />
              <button
                type="button"
                onClick={handleGenerateMilestonePosts}
                disabled={generatingPosts}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-emerald-400 px-4 text-xs font-bold text-zinc-950 hover:bg-emerald-300 disabled:opacity-50"
              >
                {generatingPosts ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                <span>
                  {isZh
                    ? "AI 生成三平台发帖文案"
                    : "Generate X / Jike / XHS Posts"}
                </span>
              </button>
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl border border-white/10 bg-black">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={milestoneCardUrl}
                alt="Milestone card preview"
                className="aspect-[1200/630] w-full object-cover"
              />
            </div>

            {generatedPosts && (
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                {(
                  [
                    ["x", "X / Twitter (EN)", generatedPosts.x],
                    ["jike", "即刻 (中文)", generatedPosts.jike],
                    ["xhs", "小红书 (中文)", generatedPosts.xhs],
                  ] as const
                ).map(([pid, title, body]) => (
                  <div
                    key={pid}
                    className="flex flex-col justify-between rounded-xl border border-white/10 bg-black/50 p-3.5"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[11px] font-bold text-emerald-300">
                          {title}
                        </span>
                        <button
                          type="button"
                          onClick={async () => {
                            await navigator.clipboard.writeText(body);
                            setCopiedPlatform(pid);
                            setTimeout(() => setCopiedPlatform(null), 1600);
                          }}
                          aria-label={`Copy ${title} post`}
                          className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-zinc-300 hover:bg-white/10"
                        >
                          {copiedPlatform === pid ? (
                            <Check className="h-3 w-3 text-emerald-400" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          <span>{copiedPlatform === pid ? "Copied" : "Copy"}</span>
                        </button>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-[11px] leading-relaxed text-zinc-300">
                        {body}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {/* Public JSON Resume API for Developers & AI Agents */}
            <div className="mt-5 rounded-2xl border border-white/10 bg-black/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-white">
                  <Code2 className="h-4 w-4 text-emerald-400" />
                  <span>
                    {isZh
                      ? "开发者专属：公开 JSON 履历 API（适配个人站 / AI Agent）"
                      : "Developer JSON CV API (For Personal Sites & AI Agents)"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const url = `${window.location.origin}/api/cv/${encodeURIComponent(profile.username || "maker")}`;
                    await navigator.clipboard.writeText(`curl -s ${url}`);
                    setCopiedJsonApi(true);
                    setTimeout(() => setCopiedJsonApi(false), 1800);
                  }}
                  aria-label="Copy JSON API curl command"
                  className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 font-mono text-[11px] font-semibold text-emerald-300 hover:bg-white/10"
                >
                  {copiedJsonApi ? (
                    <Check className="h-3 w-3" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  <span>{copiedJsonApi ? "Copied" : "curl"}</span>
                </button>
              </div>
              <pre className="mt-2 overflow-x-auto rounded-xl border border-white/10 bg-black/70 px-3 py-2 font-mono text-[11px] text-emerald-300/90">
                {`curl -s https://indiehackers.cv/api/cv/${profile.username || "maker"}`}
              </pre>
            </div>
          </div>
          </details>
        </div>
      )}
      {/* Centered Sign-In Modal */}
      {authModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex min-h-dvh items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={() => setAuthModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={isZh ? "登录 indiehackers.cv" : "Sign in to indiehackers.cv"}
        >
          <div
            className="relative max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-white/15 bg-[#0C0C11] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-white">
                  {isZh ? "登录 / 认领你的专属短链" : "Sign in & Claim Your CV"}
                </h2>
                <p className="mt-1 text-xs text-zinc-400">
                  {isZh
                    ? `登录后即可永久发布 indiehackers.cv/${profile.username} 到全网`
                    : `Sign in to publish indiehackers.cv/${profile.username} live to the cloud`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                aria-label={isZh ? "关闭登录弹窗" : "Close sign-in modal"}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <AuthPanel
              compact
              nextPath="/dashboard"
              onSuccess={(signedInEmail) => {
                setUserEmail(signedInEmail);
                setAuthModalOpen(false);
              }}
            />
          </div>
        </div>
      )}
    </div>
    </div>
  );
}
