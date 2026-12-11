"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n/context";
import { BrandMark } from "@/components/BrandMark";

export function Footer() {
  const { locale, dict } = useI18n();
  const isZh = locale === "zh";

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
            {isZh ? "赚钱项目库" : "Projects"}
          </Link>
          <Link href="/stories" className="hover:text-zinc-950 dark:hover:text-white">
            {isZh ? "创始人故事" : "Stories"}
          </Link>
          <Link href="/submit" className="hover:text-zinc-950 dark:hover:text-white">
            {isZh ? "投稿上榜" : "Submit"}
          </Link>
          <Link href="/dashboard" className="hover:text-zinc-950 dark:hover:text-white">
            {isZh ? "我的 CV / 周五战报" : "CV & Digest Studio"}
          </Link>
          <Link href="/sponsor" className="hover:text-zinc-950 dark:hover:text-white">
            {isZh ? "首页推广位" : "Sponsor"}
          </Link>
          <Link href="/pricing" className="hover:text-zinc-950 dark:hover:text-white">
            {isZh ? "定价" : "Pricing"}
          </Link>
        </div>
      </div>
    </footer>
  );
}
