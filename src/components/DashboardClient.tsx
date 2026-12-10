"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  BadgeCheck,
  BarChart3,
  Check,
  Copy,
  Crown,
  ExternalLink,
  GitCommitHorizontal,
  Globe,
  Image as ImageIcon,
  Loader2,
  MousePointerClick,
  Plus,
  Save,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Eye,
} from "lucide-react";
import type {
  AvailabilityStatus,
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
import { cn, formatMrr, generateHeatmap, slugifyUsername } from "@/lib/utils";

const LOCAL_PROFILES_KEY = "ihcv_local_profiles_v1";

type TabKey = "profile" | "products" | "verify" | "analytics" | "share";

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
    theme: "terminal",
    isCurated: false,
    isClaimed: true,
    revenueSource: "public_reported",
    totalMrr: 1200,
    mrrHistory: [
      { month: "Oct", mrr: 200 },
      { month: "Nov", mrr: 350 },
      { month: "Dec", mrr: 500 },
      { month: "Jan", mrr: 750 },
      { month: "Feb", mrr: 950 },
      { month: "Mar", mrr: 1200 },
    ],
    xHandle: clean,
    githubHandle: clean,
    website: "",
    githubStats: {
      contributionsLastYear: 640,
      publicRepos: 14,
      totalStars: 120,
      heatmap: generateHeatmap(clean.length * 37 + 7, 0.72),
    },
    techStack: ["Next.js", "TypeScript", "Tailwind CSS", "Supabase", "Stripe"],
    products: [
      {
        id: "prod-1",
        name: "My First Micro-SaaS",
        tagline: {
          en: "Solving one sharp workflow problem for indie builders.",
          zh: "解决独立开发者工作流中的一个高频刚需痛点。",
        },
        url: "https://indiehackers.cv",
        icon: "🚀",
        accentColor: "#10B981",
        status: "active",
        mrr: 1200,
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
    "stripe" | "lemonsqueezy" | "polar"
  >("stripe");
  const [stripeKey, setStripeKey] = useState("");
  const [stripeLoading, setStripeLoading] = useState(false);
  const [stripeMsg, setStripeMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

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

  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [loginEmail, setLoginEmail] = useState("");
  const [authSending, setAuthSending] = useState(false);
  const [authMsg, setAuthMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [saveMsg, setSaveMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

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
    if (!supabase) return;
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      setUserEmail(data.user.email || data.user.id);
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
              icon: String(p.icon || "🚀"),
              accentColor: String(p.accent_color || "#10B981"),
              status: (p.status as ProductStatus) || "active",
              mrr: Number(p.mrr || 0),
              exitPrice: p.exit_price ? String(p.exit_price) : undefined,
              users: p.users_label ? String(p.users_label) : undefined,
              launchedYear: Number(p.launched_year || new Date().getFullYear()),
              techStack: Array.isArray(p.tech_stack)
                ? (p.tech_stack as string[])
                : [],
            }))
          : [];

        const mrr = Number(row.total_mrr || 0);
        const loaded: MakerProfile = {
          ...createDefaultProfile(String(row.username || "maker")),
          username: String(row.username || "maker"),
          name: String(row.name || "Maker"),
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
          products: cloudProducts.length > 0 ? cloudProducts : [],
        };
        setProfile(loaded);
        setStackInput(loaded.techStack.join(", "));
        setGithubInput(loaded.githubHandle || "");
      }
    });
  }, []);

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

  const ogCardUrl = useMemo(() => {
    const params = new URLSearchParams({
      name: profile.name,
      mrr: String(profile.totalMrr),
      commits: String(profile.githubStats.contributionsLastYear),
      tagline: profile.tagline.en,
      verified: String(profile.revenueSource !== "public_reported"),
      products: profile.products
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
    const cleanUsername = slugifyUsername(profile.username) || "maker";
    const parsedStack = stackInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const activeMrrSum = profile.products
      .filter((p) => p.status === "active")
      .reduce((acc, p) => acc + (Number(p.mrr) || 0), 0);

    const nextMrr =
      profile.revenueSource === "stripe_verified"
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
      totalMrr: nextMrr,
      mrrHistory: [
        ...profile.mrrHistory.slice(0, 5),
        { month: "Now", mrr: nextMrr },
      ],
    };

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
              custom_domain: updated.customDomain || null,
              hide_branding: Boolean(updated.hideBranding),
              github_contributions: updated.githubStats.contributionsLastYear,
              github_repos: updated.githubStats.publicRepos,
              github_stars: updated.githubStats.totalStars,
              tech_stack: updated.techStack,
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
          await supabase
            .from("products")
            .delete()
            .eq("profile_id", savedRow.id);

          if (updated.products.length > 0) {
            await supabase.from("products").insert(
              updated.products.map((p, idx) => ({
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
                users_label: p.users || null,
                launched_year: p.launchedYear || new Date().getFullYear(),
                tech_stack: p.techStack || [],
                sort_order: idx,
              }))
            );
          }

          setSaveMsg({
            type: "ok",
            text: isZh
              ? `已发布到 Supabase 云端！所有人现在都可以访问 indiehackers.cv/${updated.username}`
              : `Published to Supabase cloud! Publicly live at indiehackers.cv/${updated.username}`,
          });
        }
      } else {
        setSaveMsg({
          type: "ok",
          text: isZh
            ? "已暂存到本地浏览器；输入上方邮箱登录后即可永久发布到全网公开访问。"
            : "Saved locally. Sign in with your email above to publish publicly to the cloud.",
        });
      }
    }

    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  };

  const handleMagicLinkSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase || !loginEmail.trim()) return;
    setAuthSending(true);
    setAuthMsg(null);
    const { error } = await supabase.auth.signInWithOtp({
      email: loginEmail.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
      },
    });
    setAuthSending(false);
    if (error) {
      setAuthMsg({ type: "err", text: error.message });
    } else {
      setAuthMsg({
        type: "ok",
        text: isZh
          ? `登录链接已发至 ${loginEmail.trim()}，点邮件里的链接即可自动登录！`
          : `Magic sign-in link sent to ${loginEmail.trim()}. Check your inbox!`,
      });
    }
  };

  const handleSignIn = async () => {
    const supabase = createClient();
    if (!supabase) return;
    await supabase.auth.signInWithOAuth({
      provider: "github",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
      },
    });
  };

  const handleSignOut = async () => {
    const supabase = createClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    setUserEmail(null);
  };

  const handleVerifyStripe = async (e: React.FormEvent) => {
    e.preventDefault();
    setStripeLoading(true);
    setStripeMsg(null);
    const endpointMap = {
      stripe: "/api/verify/stripe",
      lemonsqueezy: "/api/verify/lemonsqueezy",
      polar: "/api/verify/polar",
    } as const;
    try {
      const res = await fetch(endpointMap[stripeProvider], {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: stripeKey }),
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
          revenueSource:
            stripeProvider === "lemonsqueezy"
              ? "lemonsqueezy_verified"
              : "stripe_verified",
          totalMrr: data.mrr,
        }));
        const label =
          stripeProvider === "stripe"
            ? "Stripe"
            : stripeProvider === "lemonsqueezy"
              ? "Lemon Squeezy"
              : "Polar.sh";
        setStripeMsg({
          type: "ok",
          text: `${label} verified! Active MRR: ${formatMrr(data.mrr)}/mo across ${data.activeSubscriptions} active subscriptions.`,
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
          },
        }));
        setGithubMsg({
          type: "ok",
          text: `Synced @${data.username}: ${data.publicRepos} public repos, ${data.totalStars} stars.`,
        });
      }
    } catch {
      setGithubMsg({ type: "err", text: "Network error syncing GitHub." });
    } finally {
      setGithubLoading(false);
    }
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

  const postToX = () => {
    const url = `${window.location.origin}/${profile.username}`;
    const text = `Just created my Proof-of-Work Indie Hacker CV on indiehackers.cv/${profile.username} (${formatMrr(profile.totalMrr)}/mo MRR, ${profile.products.length} products shipped) 🚀`;
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const inputClass =
    "mt-1.5 h-10 w-full rounded-xl border border-white/10 bg-black/50 px-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500/50 focus:outline-none";

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {dict.dashboard.title}
          </h1>
          <p className="mt-1 text-sm text-zinc-400">{dict.dashboard.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {supabaseReady &&
            (userEmail ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="h-9 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-medium text-zinc-300 hover:bg-white/10"
              >
                {userEmail} · {dict.dashboard.signOut}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                className="h-9 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-semibold text-white hover:bg-white/10"
              >
                {dict.dashboard.signIn}
              </button>
            ))}

          <Link
            href={`/${profile.username}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 text-xs font-semibold text-zinc-200 hover:bg-white/10"
          >
            <span>{dict.dashboard.previewLive}</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-400 px-4 text-xs font-bold text-zinc-950 shadow-[0_0_20px_rgba(52,211,153,0.3)] transition-colors hover:bg-emerald-300"
          >
            {savedToast ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>{dict.dashboard.saved}</span>
              </>
            ) : (
              <>
                <Save className="h-3.5 w-3.5" />
                <span>{dict.dashboard.saveChanges}</span>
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

      <div
        className={cn(
          "mt-5 rounded-2xl border px-4 py-3 text-xs",
          supabaseReady
            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
            : "border-amber-500/25 bg-amber-500/10 text-amber-200"
        )}
      >
        {supabaseReady ? (
          userEmail ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                {isZh
                  ? `Supabase 云端已连接（已登录：${userEmail}）— 保存后将实时发布至全网可访问的 indiehackers.cv/${profile.username}`
                  : `Supabase Cloud connected (${userEmail}) — Save & Publish updates your public CV at indiehackers.cv/${profile.username}`}
              </span>
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="font-semibold text-emerald-100">
                  {isZh
                    ? "Supabase 云端数据库已就绪 · 邮箱免密登录即可公开发布你的 CV"
                    : "Supabase Cloud Ready · Sign in via Email Magic Link to publish publicly"}
                </div>
                {authMsg && (
                  <p
                    className={cn(
                      "mt-1 text-[11px]",
                      authMsg.type === "ok"
                        ? "text-emerald-300"
                        : "text-amber-300"
                    )}
                  >
                    {authMsg.text}
                  </p>
                )}
              </div>
              <form
                onSubmit={handleMagicLinkSignIn}
                className="flex items-center gap-2"
              >
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder={isZh ? "输入邮箱免密登录..." : "you@domain.com"}
                  className="h-8 w-48 rounded-lg border border-emerald-500/30 bg-black/50 px-2.5 text-xs text-white placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={authSending}
                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-emerald-400 px-3 text-xs font-bold text-zinc-950 hover:bg-emerald-300 disabled:opacity-50"
                >
                  {authSending && <Loader2 className="h-3 w-3 animate-spin" />}
                  <span>{isZh ? "发登录链接" : "Magic Link"}</span>
                </button>
              </form>
            </div>
          )
        ) : (
          dict.dashboard.demoNotice
        )}
      </div>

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

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-1.5 border-b border-white/[0.08] pb-3">
        {(
          [
            ["profile", dict.dashboard.tabProfile],
            [
              "products",
              `${dict.dashboard.tabProducts} (${profile.products.length})`,
            ],
            ["verify", dict.dashboard.tabVerify],
            ["analytics", isZh ? "访客分析" : "Analytics"],
            ["share", dict.dashboard.tabShare],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={cn(
              "rounded-xl px-4 py-2 text-xs font-semibold transition-colors",
              activeTab === key
                ? "bg-emerald-400 text-zinc-950"
                : "text-zinc-400 hover:bg-white/[0.06] hover:text-white"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab 1: Profile & Theme */}
      {activeTab === "profile" && (
        <div className="mt-6 grid gap-5 rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-6 sm:grid-cols-2">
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
                className="h-10 w-full bg-transparent font-mono text-sm font-bold text-emerald-300 focus:outline-none"
              />
            </div>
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
              <label className="block text-xs font-semibold text-zinc-400">
                {dict.dashboard.taglineLabel} (EN / 中文)
              </label>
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
                <span>AI 一键润色双语简介 (DeepSeek)</span>
              </button>
            </div>
            {aiNotice && (
              <p className="mt-1.5 text-xs text-emerald-400">{aiNotice}</p>
            )}
            <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={profile.tagline.en}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    tagline: { ...profile.tagline, en: e.target.value },
                  })
                }
                placeholder="English tagline"
                className="h-10 rounded-xl border border-white/10 bg-black/50 px-3 text-sm text-zinc-100 focus:border-emerald-500/50 focus:outline-none"
              />
              <input
                type="text"
                value={profile.tagline.zh}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    tagline: { ...profile.tagline, zh: e.target.value },
                  })
                }
                placeholder="中文一句话简介"
                className="h-10 rounded-xl border border-white/10 bg-black/50 px-3 text-sm text-zinc-100 focus:border-emerald-500/50 focus:outline-none"
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-zinc-400">
              {dict.dashboard.bioLabel} (EN / 中文)
            </label>
            <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
              <textarea
                rows={3}
                value={profile.bio.en}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    bio: { ...profile.bio, en: e.target.value },
                  })
                }
                className="rounded-xl border border-white/10 bg-black/50 p-3 text-sm text-zinc-100 focus:border-emerald-500/50 focus:outline-none"
              />
              <textarea
                rows={3}
                value={profile.bio.zh}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    bio: { ...profile.bio, zh: e.target.value },
                  })
                }
                className="rounded-xl border border-white/10 bg-black/50 p-3 text-sm text-zinc-100 focus:border-emerald-500/50 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-400">
              X (Twitter) Handle
            </label>
            <input
              type="text"
              value={profile.xHandle || ""}
              onChange={(e) =>
                setProfile({
                  ...profile,
                  xHandle: e.target.value.replace(/^@/, ""),
                })
              }
              placeholder="levelsio"
              className={cn(inputClass, "font-mono")}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-400">
              Tech Stack (comma separated)
            </label>
            <input
              type="text"
              value={stackInput}
              onChange={(e) => setStackInput(e.target.value)}
              placeholder="Next.js, Supabase, Stripe, Tailwind"
              className={cn(inputClass, "font-mono")}
            />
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
              ).map(([key, label, previewClass]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() =>
                    setProfile({ ...profile, theme: key as ProfileTheme })
                  }
                  className={cn(
                    "rounded-2xl border-2 p-3 text-left text-xs font-bold transition-all",
                    previewClass,
                    profile.theme === key
                      ? "ring-2 ring-emerald-400 ring-offset-2 ring-offset-[#0B0B0F]"
                      : "opacity-75 hover:opacity-100"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Pro Custom Domain & Branding Settings */}
          <div className="sm:col-span-2 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.04] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Crown className="h-4 w-4 text-amber-400" />
                <span className="text-xs font-bold text-white">
                  {isZh
                    ? "Pro 自定义域名与去水印"
                    : "Pro Custom Domain & White-Label"}
                </span>
                <span className="rounded-md bg-amber-400/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                  PRO
                </span>
              </div>
              <Link
                href="/pricing"
                className="font-mono text-[11px] font-semibold text-emerald-400 hover:text-emerald-300"
              >
                {isZh ? "查看 Pro 定价 →" : "Upgrade to Pro →"}
              </Link>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-semibold text-zinc-400">
                  {isZh ? "自定义域名 (CNAME)" : "Custom Domain (CNAME)"}
                </label>
                <div className="mt-1 flex items-center gap-2 rounded-xl border border-white/10 bg-black/50 px-3">
                  <Globe className="h-3.5 w-3.5 text-zinc-500" />
                  <input
                    type="text"
                    value={profile.customDomain || ""}
                    onChange={(e) =>
                      setProfile({ ...profile, customDomain: e.target.value })
                    }
                    placeholder="cv.yourdomain.com"
                    className="h-9 w-full bg-transparent font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex items-end">
                <label className="flex h-9 w-full cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-black/50 px-3 text-xs text-zinc-300">
                  <span>
                    {isZh
                      ? "隐藏页脚 indiehackers.cv 品牌"
                      : "Hide indiehackers.cv footer branding"}
                  </span>
                  <input
                    type="checkbox"
                    checked={Boolean(profile.hideBranding)}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        hideBranding: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-emerald-400"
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
          {profile.products.map((product) => (
            <div
              key={product.id}
              className="rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-5"
            >
              <div className="grid gap-3 sm:grid-cols-12">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-zinc-500">
                    Icon
                  </label>
                  <input
                    type="text"
                    value={product.icon}
                    onChange={(e) =>
                      updateProduct(product.id, { icon: e.target.value })
                    }
                    className="mt-1 h-10 w-full rounded-xl border border-white/10 bg-black/50 px-3 text-center text-lg"
                  />
                </div>
                <div className="sm:col-span-4">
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
                <div className="flex items-end justify-end sm:col-span-1">
                  <button
                    type="button"
                    onClick={() => removeProduct(product.id)}
                    aria-label="Delete product"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 text-zinc-500 hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="sm:col-span-6">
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
                <div className="sm:col-span-6">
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

      {/* Tab 3: Stripe, GitHub & Ownership Claim Verification */}
      {activeTab === "verify" && (
        <div className="mt-6 space-y-5">
          {/* Ownership Claim Verification Card */}
          {claimInfo && (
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
                          ? "主页所有权验证（域名 Meta / GitHub Bio）"
                          : "Profile Ownership Verification"}
                    </h2>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                    {isZh
                      ? "将下方验证码添加到个人网站的 <head> 或 GitHub 简介中，即可自动完成本人核验并接管该履历。"
                      : "Add the verification token below to your personal website <head> or GitHub bio to prove ownership and claim this CV."}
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

              <div className="mt-4 flex flex-col gap-3 sm:flex-row">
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
                    placeholder="your-github-username"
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

          <div className="grid gap-5 md:grid-cols-2">
          <form
            onSubmit={handleVerifyStripe}
            className="rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-6"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              <h2>
                {isZh
                  ? "多平台收入核验（只读 API Key）"
                  : "Revenue Verification (Read-Only API Key)"}
              </h2>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {(
                [
                  ["stripe", "Stripe"],
                  ["lemonsqueezy", "Lemon Squeezy"],
                  ["polar", "Polar.sh"],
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
                  : isZh
                    ? "粘贴含 subscriptions:read 权限的 Polar.sh Access Token，自动同步真实月经常性收入。"
                    : "Paste a Polar.sh Organization Access Token (subscriptions:read) to sync active MRR."}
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
                      : "polar_oat_..."
                }
                className="h-10 w-full rounded-xl border border-white/10 bg-black/50 px-3 font-mono text-xs text-zinc-100 focus:border-emerald-500/50 focus:outline-none"
              />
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
          </form>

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
          </form>
          </div>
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
              <a
                href={ogCardUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 text-xs font-semibold text-zinc-200 hover:bg-white/10"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                <span>{dict.dashboard.openImage}</span>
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
          </div>
        </div>
      )}
    </div>
  );
}
