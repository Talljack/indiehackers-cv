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
    };
  }

  const title = `${profile.name} (${formatMrr(profile.totalMrr)}/mo)`;
  const description = profile.tagline.en;
  const ogUrl = `/api/og/${encodeURIComponent(profile.username)}`;

  return {
    title,
    description,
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
  return (
    <BentoProfileClient
      initialProfile={profile}
      requestedUsername={username}
    />
  );
}
