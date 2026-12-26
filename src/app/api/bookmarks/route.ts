import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSignedInUser } from "@/lib/auth-guard";
import { readPrivateJson, writePrivateJson } from "@/lib/app-store";

export interface UserBookmarks {
  projects: string[];
  stories: string[];
  roadmapTasks: string[];
  updatedAt: string;
}

const EMPTY_BOOKMARKS: UserBookmarks = {
  projects: [],
  stories: [],
  roadmapTasks: [],
  updatedAt: "",
};

const PatchSchema = z.object({
  projects: z.array(z.string().max(120)).max(200).optional(),
  stories: z.array(z.string().max(120)).max(200).optional(),
  roadmapTasks: z.array(z.string().max(40)).max(60).optional(),
});

export async function GET() {
  const auth = await requireSignedInUser("Sign in to sync bookmarks.");
  if (!auth.ok) {
    return NextResponse.json({ signedIn: false, bookmarks: EMPTY_BOOKMARKS });
  }
  const data = await readPrivateJson<UserBookmarks>(
    `user-data/bookmarks/${auth.userId}.json`,
    EMPTY_BOOKMARKS
  );
  return NextResponse.json({ signedIn: true, bookmarks: data });
}

export async function POST(request: Request) {
  const auth = await requireSignedInUser("Sign in to save bookmarks.");
  if (!auth.ok) return auth.response;

  try {
    const parsed = PatchSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid bookmarks payload." }, { status: 400 });
    }
    const path = `user-data/bookmarks/${auth.userId}.json`;
    const existing = await readPrivateJson<UserBookmarks>(path, EMPTY_BOOKMARKS);
    const next: UserBookmarks = {
      projects: parsed.data.projects ?? existing.projects,
      stories: parsed.data.stories ?? existing.stories,
      roadmapTasks: parsed.data.roadmapTasks ?? existing.roadmapTasks,
      updatedAt: new Date().toISOString(),
    };
    const saved = await writePrivateJson(path, next);
    if (!saved) {
      return NextResponse.json(
        { error: "Unable to persist bookmarks." },
        { status: 500 }
      );
    }
    return NextResponse.json({ ok: true, bookmarks: next });
  } catch {
    return NextResponse.json({ error: "Unable to save bookmarks." }, { status: 500 });
  }
}
