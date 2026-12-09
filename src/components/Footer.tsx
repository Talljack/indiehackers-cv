"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n/context";
import { BrandMark } from "@/components/BrandMark";

export function Footer() {
  const { dict } = useI18n();

  return (
    <footer className="border-t border-zinc-200/80 bg-white dark:border-white/[0.08] dark:bg-[#050507]">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-zinc-500 sm:flex-row sm:items-center sm:px-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-mono font-semibold text-zinc-900 dark:text-zinc-200">
            <BrandMark size={20} />
            <span>
              indiehackers
              <span className="text-emerald-600 dark:text-emerald-400">.cv</span>
            </span>
          </div>
          <p>{dict.brand.disclaimer}</p>
        </div>
        <div className="flex flex-wrap items-center gap-5 font-medium text-zinc-600 dark:text-zinc-400">
          <Link href="/#directory" className="hover:text-zinc-950 dark:hover:text-white">
            {dict.nav.explore}
          </Link>
          <Link href="/stories" className="hover:text-zinc-950 dark:hover:text-white">
            {dict.nav.stories}
          </Link>
          <Link href="/radar" className="hover:text-zinc-950 dark:hover:text-white">
            Radar
          </Link>
          <Link href="/submit" className="hover:text-zinc-950 dark:hover:text-white">
            Submit
          </Link>
          <Link href="/pricing" className="hover:text-zinc-950 dark:hover:text-white">
            Pricing
          </Link>
          <Link href="/dashboard" className="hover:text-zinc-950 dark:hover:text-white">
            {dict.nav.dashboard}
          </Link>
          <Link
            href="/levelsio"
            className="font-mono text-emerald-600 hover:text-emerald-700 dark:text-emerald-400/90 dark:hover:text-emerald-300"
          >
            /levelsio
          </Link>
        </div>
      </div>
    </footer>
  );
}
