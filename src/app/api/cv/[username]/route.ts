import { NextResponse } from "next/server";
import { getMakerByUsername } from "@/lib/profiles";

export async function GET(
  _request: Request,
  context: { params: Promise<{ username: string }> }
) {
  const { username } = await context.params;
  const profile = await getMakerByUsername(username);

  if (!profile || profile.privateMode) {
    return NextResponse.json(
      { error: "Maker profile not found." },
      {
        status: 404,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Cache-Control": "private, no-store",
        },
      }
    );
  }

  const hideMrr = Boolean(profile.shipModeEnabled);
  const visibleProducts = profile.products.filter((p) => !p.hidden);

  return NextResponse.json(
    {
      schema: "https://indiehackers.cv/schema/v1/cv.json",
      profileUrl: `https://indiehackers.cv/${profile.username}`,
      username: profile.username,
      name: profile.name,
      avatarUrl: profile.avatarUrl ?? null,
      location: profile.location,
      status: profile.status,
      tagline: profile.tagline,
      bio: profile.bio,
      verifiedRevenue: {
        totalMrrUsd: hideMrr ? null : profile.totalMrr,
        source: hideMrr ? "hidden" : profile.revenueSource,
        isVerified: !hideMrr && profile.revenueSource !== "public_reported",
      },
      github: {
        handle: profile.githubHandle ?? null,
        contributionsLastYear: profile.githubStats.contributionsLastYear,
        publicRepos: profile.githubStats.publicRepos,
        totalStars: profile.githubStats.totalStars,
      },
      activePlatforms: profile.activePlatforms ?? null,
      links: {
        x: profile.xHandle ? `https://x.com/${profile.xHandle}` : null,
        github: profile.githubHandle
          ? `https://github.com/${profile.githubHandle}`
          : null,
        producthunt: profile.producthuntHandle
          ? `https://www.producthunt.com/@${profile.producthuntHandle}`
          : null,
        linkedin: profile.linkedinHandle
          ? `https://www.linkedin.com/in/${profile.linkedinHandle}`
          : null,
        appstore: profile.appstoreUrl ?? null,
        jike: profile.jikeUrl ?? null,
        xiaohongshu: profile.xiaohongshuUrl ?? null,
        youtube: profile.youtubeUrl ?? null,
        website: profile.website ?? null,
      },
      techStack: profile.techStack,
      products: visibleProducts.map((p) => ({
        name: p.name,
        icon: p.icon,
        status: p.status,
        mrrUsd: hideMrr ? null : p.mrr,
        url: p.url ?? null,
        tagline: p.tagline,
        launchedYear: p.launchedYear,
        exitPrice: p.exitPrice ?? null,
        lesson: p.lesson ?? null,
        techStack: p.techStack,
      })),
      milestones: profile.milestones,
    },
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300",
      },
    }
  );
}
