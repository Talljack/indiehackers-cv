import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Lock } from "lucide-react";
import { isValidPublicHandle } from "@/lib/auth-guard";
import { getMakerByUsername } from "@/lib/profiles";
import { createServerSupabase } from "@/lib/supabase/server";
import { formatMrr } from "@/lib/utils";
import { BentoProfileClient } from "@/components/BentoProfileClient";

export const revalidate = 60;

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ lang?: string }>;
}): Promise<Metadata> {
  const [{ username }, sp] = await Promise.all([params, searchParams]);
  if (!isValidPublicHandle(username)) {
    return {
      title: "Page Not Found",
      robots: { index: false, follow: false },
    };
  }
  const profile = await getMakerByUsername(username);
  if (!profile) {
    notFound();
  }
  if (!profile) {
    return {
      title: "Page Not Found",
      robots: { index: false, follow: false },
    };
  }
  if (profile.privateMode) {
    return {
      title: `Private Profile`,
      description: `This maker profile is set to private.`,
      robots: { index: false, follow: false },
    };
  }

  const isZh = sp.lang === "zh";
  const showPublicMrr = !profile.shipModeEnabled && profile.totalMrr > 0;
  const title = showPublicMrr
    ? `${profile.name} (${formatMrr(profile.totalMrr)}/mo)`
    : isZh
      ? `${profile.name} · 独立开发者名片`
      : `${profile.name} · Indie Maker`;
  const description = isZh
    ? profile.tagline.zh || profile.tagline.en || `${profile.name} 的独立开发者名片 · indiehackers.cv`
    : profile.tagline.en || profile.tagline.zh || `${profile.name}'s Indie Maker CV on indiehackers.cv`;
  const ogUrl = `/api/og/${encodeURIComponent(profile.username)}${isZh ? "?lang=zh" : ""}`;
  const basePath = `/${encodeURIComponent(profile.username)}`;

  return {
    title,
    description,
    alternates: {
      canonical: isZh ? `${basePath}?lang=zh` : basePath,
      languages: {
        en: basePath,
        "zh-CN": `${basePath}?lang=zh`,
        "x-default": basePath,
      },
    },
    openGraph: {
      title: `${title} · indiehackers.cv`,
      description,
      locale: isZh ? "zh_CN" : "en_US",
      images: [{ url: ogUrl, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} · indiehackers.cv`,
      description,
      images: [ogUrl],
    },
  };
}

export default async function MakerProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  if (!isValidPublicHandle(username)) {
    notFound();
  }
  const profile = await getMakerByUsername(username);
  if (!profile) {
    notFound();
  }

  if (profile?.privateMode) {
    let isOwner = false;
    try {
      const supabase = await createServerSupabase();
      const { data: auth } = (await supabase?.auth.getUser()) ?? { data: null };
      if (auth?.user && supabase) {
        const { data: row } = await supabase
          .from("profiles")
          .select("username")
          .eq("user_id", auth.user.id)
          .maybeSingle();
        if (row?.username?.toLowerCase() === profile.username.toLowerCase()) {
          isOwner = true;
        }
      }
    } catch {
      // ignore
    }
    if (!isOwner) {
      return (
        <div className="flex min-h-[70vh] items-center justify-center px-4 py-16">
          <div className="w-full max-w-md rounded-3xl border border-zinc-200 bg-white p-8 text-center shadow-sm dark:border-white/10 dark:bg-[#0B0B0F]">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-500 dark:bg-white/[0.06] dark:text-zinc-300">
              <Lock className="h-5 w-5" />
            </div>
            <h1 className="mt-4 text-lg font-bold text-zinc-950 dark:text-white">
              This profile is private / 该主页已设为仅自己可见
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              The creator is currently using indiehackers.cv in private mode.
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <Link
                href="/"
                className="rounded-xl border border-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-white/10 dark:text-zinc-200 dark:hover:bg-white/5"
              >
                Explore Directory
              </Link>
              <Link
                href="/dashboard"
                className="rounded-xl bg-emerald-400 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-emerald-300"
              >
                Owner Sign In
              </Link>
            </div>
          </div>
        </div>
      );
    }
  }
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://indiehackers.cv"
  ).replace(/\/$/, "");
  const personJsonLd = profile
    ? {
        "@context": "https://schema.org",
        "@type": "Person",
        name: profile.name,
        alternateName: `@${profile.username}`,
        url: `${siteUrl}/${encodeURIComponent(profile.username)}`,
        description: profile.tagline.en,
        ...(profile.avatarUrl ? { image: profile.avatarUrl } : {}),
        sameAs: [
          profile.website,
          profile.xHandle ? `https://x.com/${profile.xHandle}` : null,
          profile.githubHandle
            ? `https://github.com/${profile.githubHandle}`
            : null,
        ].filter(Boolean),
      }
    : null;

  return (
    <>
      {personJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
        />
      )}
      <BentoProfileClient
        initialProfile={profile}
        requestedUsername={username}
      />
    </>
  );
}
