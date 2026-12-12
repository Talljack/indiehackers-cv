import { NextResponse } from "next/server";
import { getMakerByUsername } from "@/lib/profiles";

export async function GET(
  _request: Request,
  context: { params: Promise<{ username: string }> }
) {
  const { username } = await context.params;
  const profile = await getMakerByUsername(username);

  if (!profile) {
    return NextResponse.json(
      { error: "Maker profile not found." },
      {
        status: 404,
        headers: { "Access-Control-Allow-Origin": "*" },
      }
    );
  }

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
        totalMrrUsd: profile.totalMrr,
        source: profile.revenueSource,
        isVerified: profile.revenueSource !== "public_reported",
      },
      github: {
        handle: profile.githubHandle ?? null,
        contributionsLastYear: profile.githubStats.contributionsLastYear,
        publicRepos: profile.githubStats.publicRepos,
        totalStars: profile.githubStats.totalStars,
      },
      links: {
        x: profile.xHandle ? `https://x.com/${profile.xHandle}` : null,
        github: profile.githubHandle
          ? `https://github.com/${profile.githubHandle}`
          : null,
        website: profile.website ?? null,
      },
      techStack: profile.techStack,
      products: profile.products.map((p) => ({
        name: p.name,
        icon: p.icon,
        status: p.status,
        mrrUsd: p.mrr,
        url: p.url ?? null,
        tagline: p.tagline,
        launchedYear: p.launchedYear,
        forSale: Boolean(p.forSale),
        askingPrice: p.askingPrice ?? null,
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
