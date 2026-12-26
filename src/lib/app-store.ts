import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";
import { getServiceSupabase } from "@/lib/billing";

const BUCKET = "app-state";
let bucketChecked = false;

async function ensurePrivateBucket() {
  if (bucketChecked) return;
  const admin = getServiceSupabase();
  if (!admin) return;
  try {
    await admin.storage.createBucket(BUCKET, {
      public: false,
      fileSizeLimit: 2 * 1024 * 1024,
      allowedMimeTypes: ["application/json"],
    });
  } catch {
    // bucket already exists
  }
  bucketChecked = true;
}

export async function readPrivateJson<T>(
  path: string,
  fallback: T
): Promise<T> {
  const admin = getServiceSupabase();
  if (!admin) return fallback;
  try {
    const { data, error } = await admin.storage.from(BUCKET).download(path);
    if (error || !data) return fallback;
    const text = await data.text();
    if (!text) return fallback;
    return JSON.parse(text) as T;
  } catch {
    return fallback;
  }
}

export async function writePrivateJson<T>(
  path: string,
  payload: T
): Promise<boolean> {
  const admin = getServiceSupabase();
  if (!admin) return false;
  try {
    await ensurePrivateBucket();
    const body = JSON.stringify(payload, null, 2);
    const { error } = await admin.storage
      .from(BUCKET)
      .upload(path, new Blob([body], { type: "application/json" }), {
        contentType: "application/json",
        upsert: true,
        cacheControl: "0",
      });
    return !error;
  } catch {
    return false;
  }
}

export async function deletePrivateJson(path: string): Promise<boolean> {
  const admin = getServiceSupabase();
  if (!admin) return false;
  try {
    const { error } = await admin.storage.from(BUCKET).remove([path]);
    return !error;
  } catch {
    return false;
  }
}

function getVaultKey(): Buffer {
  const secret =
    process.env.ENCRYPTION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) {
    throw new Error(
      "Vault encryption requires ENCRYPTION_SECRET or SUPABASE_SERVICE_ROLE_KEY."
    );
  }
  return createHash("sha256").update(secret).digest();
}

export function encryptSecret(plaintext: string): string {
  const key = getVaultKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64")}.${tag.toString("base64")}.${enc.toString("base64")}`;
}

export function decryptSecret(encoded: string): string | null {
  try {
    const parts = encoded.split(".");
    if (parts.length !== 3) return null;
    const key = getVaultKey();
    const iv = Buffer.from(parts[0], "base64");
    const tag = Buffer.from(parts[1], "base64");
    const enc = Buffer.from(parts[2], "base64");
    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(enc), decipher.final()]).toString(
      "utf8"
    );
  } catch {
    return null;
  }
}

import type { LaunchTrophy, MakerPlatform } from "@/types/profile";

export interface CrossPromoPartner {
  username: string;
  name: string;
  url: string;
  tagline?: string;
}

export interface GithubDayCell {
  date: string;
  count: number;
  level: number;
}

export interface GithubContributionStats {
  currentStreak: number;
  longestStreak: number;
  activeDays: number;
  bestDayCount: number;
  bestDayDate?: string;
}

export interface VerifiedProfileMeta {
  verifiedAt?: string;
  source?: string;
  mrrHistory?: { month: string; mrr: number }[];
  githubHeatmap?: number[];
  githubDays?: GithubDayCell[];
  githubContributions?: number;
  githubStreakStats?: GithubContributionStats;
  githubVerifiedAt?: string;
  waitlistEnabled?: boolean;
  waitlistHeadline?: string;
  autoSyncEnabled?: boolean;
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
  crossPromoPartners?: CrossPromoPartner[];
  launchTrophies?: LaunchTrophy[];
  productCovers?: Record<string, string>;
}

export async function getVerifiedProfileMeta(
  username: string
): Promise<VerifiedProfileMeta | null> {
  const clean = username.trim().toLowerCase();
  if (!clean) return null;
  return readPrivateJson<VerifiedProfileMeta | null>(
    `verified-meta/${clean}.json`,
    null
  );
}

export async function getPrivateUsernames(): Promise<Set<string>> {
  const arr = await readPrivateJson<string[]>("private-profiles.json", []);
  return new Set(
    (Array.isArray(arr) ? arr : []).map((u) => String(u).trim().toLowerCase())
  );
}

export async function setUsernamePrivateFlag(
  username: string,
  isPrivate: boolean
): Promise<boolean> {
  const clean = username.trim().toLowerCase();
  if (!clean) return false;
  const set = await getPrivateUsernames();
  if (isPrivate) set.add(clean);
  else set.delete(clean);
  return writePrivateJson("private-profiles.json", Array.from(set));
}

export async function mergeVerifiedProfileMeta(
  username: string,
  patch: Partial<VerifiedProfileMeta>
): Promise<boolean> {
  const clean = username.trim().toLowerCase();
  if (!clean) return false;
  const existing = (await getVerifiedProfileMeta(clean)) ?? {};
  return writePrivateJson(`verified-meta/${clean}.json`, {
    ...existing,
    ...patch,
  });
}

export async function deleteVerifiedProfileMeta(
  username: string
): Promise<boolean> {
  const clean = username.trim().toLowerCase();
  if (!clean) return false;
  return deletePrivateJson(`verified-meta/${clean}.json`);
}

export async function migrateVerifiedProfileMeta(
  oldUsername: string,
  newUsername: string
): Promise<void> {
  const oldClean = oldUsername.trim().toLowerCase();
  const newClean = newUsername.trim().toLowerCase();
  if (!oldClean || !newClean || oldClean === newClean) return;
  const existing = await getVerifiedProfileMeta(oldClean);
  if (existing) {
    await mergeVerifiedProfileMeta(newClean, existing);
    await deleteVerifiedProfileMeta(oldClean);
  }
  const privateSet = await getPrivateUsernames();
  if (privateSet.has(oldClean)) {
    privateSet.delete(oldClean);
    privateSet.add(newClean);
    await writePrivateJson("private-profiles.json", Array.from(privateSet));
  }
}

interface StoredVaultKey {
  encryptedKey: string;
  username: string;
  updatedAt: string;
}

export async function saveEncryptedStripeKey(
  userId: string,
  username: string,
  apiKey: string
): Promise<boolean> {
  return writePrivateJson<StoredVaultKey>(`vault/stripe-keys/${userId}.json`, {
    encryptedKey: encryptSecret(apiKey),
    username: username.trim().toLowerCase(),
    updatedAt: new Date().toISOString(),
  });
}

export async function getDecryptedStripeKey(
  userId: string
): Promise<string | null> {
  const data = await readPrivateJson<StoredVaultKey | null>(
    `vault/stripe-keys/${userId}.json`,
    null
  );
  if (!data?.encryptedKey) return null;
  return decryptSecret(data.encryptedKey);
}

export async function deleteEncryptedStripeKey(
  userId: string
): Promise<boolean> {
  return deletePrivateJson(`vault/stripe-keys/${userId}.json`);
}
