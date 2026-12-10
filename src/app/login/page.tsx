import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AuthPanel } from "@/components/AuthPanel";
import { BrandMark } from "@/components/BrandMark";

export const metadata: Metadata = {
  title: "Sign In — indiehackers.cv",
  description:
    "Sign in with Google, GitHub, or 6-digit email verification code to publish and manage your indiehackers.cv Proof-of-Work Bento CV.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const nextPath = sp.next && sp.next.startsWith("/") ? sp.next : "/dashboard";

  return (
    <div className="mx-auto flex min-h-[calc(100vh-140px)] max-w-md flex-col justify-center px-4 py-12">
      <div className="mb-6 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back</span>
        </Link>
        <div className="flex items-center gap-2 font-mono text-xs font-bold text-zinc-900 dark:text-white">
          <BrandMark size={20} />
          <span>
            indiehackers
            <span className="text-emerald-600 dark:text-emerald-400">.cv</span>
          </span>
        </div>
      </div>

      <AuthPanel nextPath={nextPath} initialError={sp.error || null} />
    </div>
  );
}
