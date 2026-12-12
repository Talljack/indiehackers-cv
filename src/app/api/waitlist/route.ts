import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSignedInUser } from "@/lib/auth-guard";
import { getServiceSupabase } from "@/lib/billing";
import {
  getVerifiedProfileMeta,
  mergeVerifiedProfileMeta,
  readPrivateJson,
  writePrivateJson,
} from "@/lib/app-store";
import { slugifyUsername } from "@/lib/utils";

export interface WaitlistEntry {
  email: string;
  note?: string;
  productName?: string;
  createdAt: string;
}

interface WaitlistStore {
  entries: WaitlistEntry[];
}

const JoinSchema = z.object({
  username: z.string().min(1).max(64),
  email: z.string().email().max(160),
  note: z.string().max(240).optional(),
  productName: z.string().max(100).optional(),
});

const SettingsSchema = z.object({
  waitlistEnabled: z.boolean(),
  waitlistHeadline: z.string().max(140).optional(),
});

export async function GET() {
  const auth = await requireSignedInUser("Please sign in to view your waitlist.");
  if (!auth.ok) return auth.response;

  const admin = getServiceSupabase();
  if (!admin) {
    return NextResponse.json({ entries: [], waitlistEnabled: true, waitlistHeadline: "" });
  }

  const { data: prof } = await admin
    .from("profiles")
    .select("username")
    .eq("user_id", auth.userId)
    .maybeSingle();

  if (!prof?.username) {
    return NextResponse.json({ entries: [], waitlistEnabled: true, waitlistHeadline: "" });
  }

  const clean = prof.username.toLowerCase();
  const [store, meta] = await Promise.all([
    readPrivateJson<WaitlistStore>(`waitlist/${clean}.json`, { entries: [] }),
    getVerifiedProfileMeta(clean),
  ]);

  return NextResponse.json({
    username: clean,
    entries: store.entries,
    waitlistEnabled: meta?.waitlistEnabled ?? true,
    waitlistHeadline: meta?.waitlistHeadline ?? "",
  });
}

export async function PATCH(request: Request) {
  const auth = await requireSignedInUser("Please sign in to update waitlist settings.");
  if (!auth.ok) return auth.response;

  try {
    const parsed = SettingsSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid waitlist settings." }, { status: 400 });
    }
    const admin = getServiceSupabase();
    if (!admin) {
      return NextResponse.json({ error: "Storage unavailable." }, { status: 503 });
    }
    const { data: prof } = await admin
      .from("profiles")
      .select("username")
      .eq("user_id", auth.userId)
      .maybeSingle();
    if (!prof?.username) {
      return NextResponse.json({ error: "Create your profile first." }, { status: 400 });
    }
    await mergeVerifiedProfileMeta(prof.username, {
      waitlistEnabled: parsed.data.waitlistEnabled,
      waitlistHeadline: parsed.data.waitlistHeadline?.trim() || undefined,
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to save settings." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const parsed = JoinSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const username = slugifyUsername(parsed.data.username);
    const email = parsed.data.email.trim().toLowerCase();
    if (!username) {
      return NextResponse.json({ error: "Invalid creator handle." }, { status: 400 });
    }

    const path = `waitlist/${username}.json`;
    const store = await readPrivateJson<WaitlistStore>(path, { entries: [] });
    const exists = store.entries.some((e) => e.email.toLowerCase() === email);
    if (!exists) {
      store.entries.unshift({
        email,
        note: parsed.data.note?.trim() || undefined,
        productName: parsed.data.productName?.trim() || undefined,
        createdAt: new Date().toISOString(),
      });
      await writePrivateJson(path, { entries: store.entries.slice(0, 500) });
    }

    return NextResponse.json({
      ok: true,
      alreadyJoined: exists,
      count: store.entries.length,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to join waitlist right now." },
      { status: 500 }
    );
  }
}
