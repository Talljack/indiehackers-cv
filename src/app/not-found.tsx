"use client";

import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";

export default function NotFoundPage() {
  const { locale } = useI18n();
  const isZh = locale === "zh";

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-16">
      <div className="w-full max-w-md rounded-3xl border border-zinc-200 bg-white p-8 text-center shadow-sm dark:border-white/10 dark:bg-[#0B0B0F]">
        <div className="mx-auto inline-flex rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
          404 · NOT FOUND
        </div>
        <h1 className="mt-4 text-xl font-extrabold tracking-tight text-zinc-950 dark:text-white">
          {isZh
            ? "页面不存在，或该短链尚未被认领"
            : "Page not found — or this handle isn't claimed yet"}
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
          {isZh
            ? "你可以返回盈利项目库与创始人故事，或前往工作台免费认领你的专属 indiehackers.cv 履历短链。"
            : "Return to the profitable projects directory or claim your own verified indiehackers.cv short link in Maker Studio."}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <Link
            href="/#directory"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-zinc-200 px-4 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-white/10 dark:text-zinc-200 dark:hover:bg-white/5"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{isZh ? "逛赚钱项目库" : "Explore Directory"}</span>
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-400 px-4 text-xs font-bold text-zinc-950 transition-colors hover:bg-emerald-300"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{isZh ? "免费领 CV 短链" : "Claim Your CV"}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
