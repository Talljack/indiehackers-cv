import type { Metadata } from "next";
import { getMakerByUsername } from "@/lib/profiles";
import { formatMrr } from "@/lib/utils";
import { BentoProfileClient } from "@/components/BentoProfileClient";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const profile = await getMakerByUsername(username);
  if (!profile) {
    return {
      title: `Claim /${username}`,
      description: `indiehackers.cv/${username} is available to claim.`,
      robots: { index: false, follow: true },
    };
  }

  const title = `${profile.name} (${formatMrr(profile.totalMrr)}/mo)`;
  const description = profile.tagline.en;
  const ogUrl = `/api/og/${encodeURIComponent(profile.username)}`;

  return {
    title,
    description,
    alternates: {
      canonical: `/${encodeURIComponent(profile.username)}`,
    },
    openGraph: {
      title: `${title} · indiehackers.cv`,
      description,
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
  const profile = await getMakerByUsername(username);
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
