"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n/context";
import { BrandMark } from "@/components/BrandMark";

export function Footer() {
  const { locale, dict } = useI18n();
  const isZh = locale === "zh";

  return (
    <footer className="border-t border-zinc-200/80 bg-white dark:border-white/[0.08] dark:bg-[#050507]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-mono text-sm font-bold text-zinc-950 dark:text-white">
              <BrandMark size={22} />
              <span>
                indiehackers
                <span className="text-emerald-600 dark:text-emerald-400">.cv</span>
              </span>
            </div>
            <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              {isZh
                ? "全球独立开发者赚钱项目库、真实故事拆解与可验真 Proof-of-Work CV 平台。"
                : "Profitable indie projects database, founder playbooks, and verified Proof-of-Work CVs."}
            </p>
            <p className="text-[11px] text-zinc-400 dark:text-zinc-500">
              {dict.brand.disclaimer}
            </p>
          </div>

          {/* Product */}
          <div>
            <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-200">
              {isZh ? "核心产品" : "Product"}
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
              <li>
                <Link href="/#directory" className="hover:text-zinc-950 dark:hover:text-white">
                  {isZh ? "赚钱项目库 & 收入榜" : "Projects & MRR Leaderboard"}
                </Link>
              </li>
              <li>
                <Link href="/stories" className="hover:text-zinc-950 dark:hover:text-white">
                  {isZh ? "创始人故事拆解" : "Founder Stories & Playbooks"}
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-zinc-950 dark:hover:text-white">
                  {isZh ? "CV 制作与周五战报机" : "CV Builder & Friday Digest"}
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="hover:text-zinc-950 dark:hover:text-white">
                  {isZh ? "定价与会员权益" : "Pricing & Pro Access"}
                </Link>
              </li>
            </ul>
          </div>

          {/* Growth & Community */}
          <div>
            <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-200">
              {isZh ? "增长与社区" : "Growth & Tools"}
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
              <li>
                <Link href="/submit" className="hover:text-zinc-950 dark:hover:text-white">
                  {isZh ? "投稿项目与故事（免费收录）" : "Submit Project & Story"}
                </Link>
              </li>
              <li>
                <Link href="/sponsor" className="hover:text-zinc-950 dark:hover:text-white">
                  {isZh ? "首页精选推广位 ($19/周)" : "Book Sponsor Slot ($19/wk)"}
                </Link>
              </li>
              <li>
                <Link href="/launch" className="hover:text-zinc-950 dark:hover:text-white">
                  {isZh ? "Launch Kit · 60+ 导航站清单" : "Launch Kit · 60+ Directories"}
                </Link>
              </li>
              <li>
                <Link href="/for-sale" className="hover:text-zinc-950 dark:hover:text-white">
                  {isZh ? "Micro-SaaS 待售尽调室" : "Micro-SaaS For Sale"}
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal & Trust */}
          <div>
            <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-200">
              {isZh ? "条款与保障" : "Legal & Support"}
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
              <li>
                <Link href="/privacy" className="hover:text-zinc-950 dark:hover:text-white">
                  {isZh ? "隐私政策 (Privacy)" : "Privacy Policy"}
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-zinc-950 dark:hover:text-white">
                  {isZh ? "服务条款 (Terms)" : "Terms of Service"}
                </Link>
              </li>
              <li>
                <Link href="/refund" className="hover:text-zinc-950 dark:hover:text-white">
                  {isZh ? "7 天无理由退款政策" : "7-Day Refund Guarantee"}
                </Link>
              </li>
              <li>
                <a
                  href="mailto:support@indiehackers.cv"
                  className="font-mono text-emerald-600 hover:underline dark:text-emerald-400"
                >
                  support@indiehackers.cv
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-6 font-mono text-[11px] text-zinc-400 dark:border-white/[0.06] dark:text-zinc-500">
          <span>© {new Date().getFullYear()} indiehackers.cv</span>
          <span>
            {isZh
              ? "Stripe 安全收款 · 只读 API 核验 · 7 天无理由退款"
              : "Secured by Stripe · Read-Only API Verification · 7-Day Refund Guarantee"}
          </span>
        </div>
      </div>
    </footer>
  );
}
