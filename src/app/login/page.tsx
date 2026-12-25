import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AuthPanel } from "@/components/AuthPanel";
import { getServerLocale } from "@/lib/i18n/server";
import { slugifyUsername } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Sign In",
  description:
    "Sign in with Google, GitHub, or 6-digit email verification code to publish and manage your indiehackers.cv Proof-of-Work Bento CV.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; claim?: string; error?: string }>;
}) {
  const [sp, locale] = await Promise.all([searchParams, getServerLocale()]);
  const cleanClaim = sp.claim ? slugifyUsername(sp.claim) : null;
  const nextPath =
    sp.next && sp.next.startsWith("/") && !sp.next.startsWith("//")
      ? sp.next
      : cleanClaim
        ? `/dashboard?claim=${encodeURIComponent(cleanClaim)}`
        : "/dashboard";

  return (
    <div className="mx-auto flex min-h-[calc(100vh-140px)] max-w-md flex-col justify-center px-4 py-12">
      <div className="mb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{locale === "zh" ? "返回首页" : "Back to home"}</span>
        </Link>
      </div>

      <AuthPanel
        nextPath={nextPath}
        claimHandle={cleanClaim}
        initialError={sp.error || null}
      />
    </div>
  );
}
