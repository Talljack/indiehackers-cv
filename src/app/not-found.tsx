import Link from "next/link";
import { ArrowLeft, BookOpen, Layers, Sparkles } from "lucide-react";
import { getServerLocale } from "@/lib/i18n/server";

export default async function NotFound() {
  const locale = await getServerLocale();
  const isZh = locale === "zh";

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 font-mono text-xl font-black text-emerald-600 dark:text-emerald-400">
        404
      </div>
      <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-zinc-950 sm:text-3xl dark:text-white">
        {isZh ? "页面走丢了" : "Page Not Found"}
      </h1>
      <p className="mt-2.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
        {isZh
          ? "你要访问的页面不存在或已被移动。你可以回到赚钱项目库、查看创始人故事，或直接创建你的独立开发者 CV。"
          : "The page you requested doesn't exist or has moved. Explore profitable indie projects, read founder playbooks, or claim your Maker CV."}
      </p>

      <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
        <Link
          href="/"
          className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl bg-zinc-950 px-4 text-xs font-bold text-white hover:bg-zinc-800 dark:bg-emerald-400 dark:text-zinc-950 dark:hover:bg-emerald-300"
        >
          <Layers className="h-3.5 w-3.5" />
          <span>{isZh ? "赚钱项目库" : "Profitable Projects"}</span>
        </Link>
        <Link
          href="/stories"
          className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-zinc-200 bg-white px-4 text-xs font-semibold text-zinc-800 hover:border-emerald-500/40 dark:border-white/15 dark:bg-white/5 dark:text-zinc-200"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>{isZh ? "创始人故事" : "Founder Stories"}</span>
        </Link>
        <Link
          href="/dashboard"
          className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-zinc-200 bg-white px-4 text-xs font-semibold text-zinc-800 hover:border-emerald-500/40 dark:border-white/15 dark:bg-white/5 dark:text-zinc-200"
        >
          <Sparkles className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>{isZh ? "创建我的 CV" : "Claim My CV"}</span>
        </Link>
      </div>

      <Link
        href="/"
        className="mt-6 inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>{isZh ? "返回首页" : "Back Home"}</span>
      </Link>
    </div>
  );
}
