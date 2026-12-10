"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BarChart3,
  Check,
  Crown,
  Globe,
  Loader2,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";

type BillingCycle = "monthly" | "yearly";

export function PricingClient() {
  const { locale } = useI18n();
  const isZh = locale === "zh";
  const [cycle, setCycle] = useState<BillingCycle>("yearly");
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    type: "info" | "err";
    text: string;
  } | null>(null);

  const handleCheckout = async (
    plan: "monthly" | "yearly" | "lifetime" | "sale_boost" | "launch_kit" | "dfy_submit"
  ) => {
    setLoadingPlan(plan);
    setNotice(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({
          type: "err",
          text: data.error || "Checkout failed.",
        });
      } else if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else {
        setNotice({
          type: "info",
          text: isZh
            ? "Creem / Stripe 双通道收款接口已就绪！配置 CREEM_API_KEY（或 STRIPE_SECRET_KEY）后即可直接跳转真实收款页并自动解锁权益。"
            : data.message,
        });
      }
    } catch {
      setNotice({
        type: "err",
        text: isZh ? "网络异常，请重试。" : "Network error starting checkout.",
      });
    } finally {
      setLoadingPlan(null);
    }
  };

  const freeFeatures = isZh
    ? [
        "永久免费 indiehackers.cv/你的名字 短链",
        "3 套 Bento 履历主题（Obsidian / Minimal / Paper）",
        "Stripe 只读 MRR 验证 + GitHub 热力图同步",
        "无限生成 1200×630 X 分享卡片 + README SVG 徽章",
        "基础 7 天访问量与产品点击统计",
      ]
    : [
        "Free forever indiehackers.cv/you vanity URL",
        "All 3 Bento themes (Obsidian, Minimal, Paper)",
        "Read-only Stripe MRR verification & GitHub heatmap",
        "Unlimited 1200×630 X share cards & README SVG badge",
        "Basic 7-day profile views & product click stats",
      ];

  const proFeatures = isZh
    ? [
        "包含免费版全部功能 + 6 大支付平台核验（含 Creem）",
        "每周五自动战报机（GitHub + MRR + 16:9 & 3:4 双海报）",
        "无限次 DeepSeek AI 生成 X / V2EX / 即刻 / PH 文案",
        "绑定自定义域名（cv.yourdomain.com）+ 去除平台水印",
        "完整访客趋势分析 & Launch Kit 完整发布包权限",
        "独立开发者名录 & 每日雷达优先曝光位",
      ]
    : [
        "Everything in Free + 6 payment verifiers (incl. Creem)",
        "Friday Auto-Digest Machine (GitHub + MRR + 16:9 & 3:4 posters)",
        "Unlimited DeepSeek AI posts for X, V2EX, Jike & Product Hunt",
        "Custom domain (cv.yourdomain.com) & white-label CV",
        "Full profile conversion analytics & Launch Kit Pro access",
        "Priority placement in Maker Directory & Daily Radar",
      ];

  const lifetimeFeatures = isZh
    ? [
        "一次性买断，终身享有全部 Pro 权益",
        "零续费，包含未来所有新 Bento 模块与主题",
        "专属「Early Maker #1–100」金色认证徽章",
        "优先收录至《顶尖独立开发者实战案例库》",
        "直接进入创始人私密 Build in Public 反馈群",
      ]
    : [
        "One-time payment — all Pro features forever",
        "Zero recurring fees + all future Bento widgets & themes",
        "Exclusive Early Maker #1–100 gold badge on your CV",
        "Priority editorial review for Founder Playbooks",
        "Direct founder feedback & feature request priority",
      ];

  const faqs = isZh
    ? [
        {
          q: "Stripe 收入验证安全吗？会扣款或看我的账单吗？",
          a: "绝对安全。我们仅要求使用只读权限的 Stripe Restricted Key（rk_live_...），服务端只汇总活跃订阅 MRR，不存储客户邮箱或银行信息。",
        },
        {
          q: "我现在还是 $0 MRR，值得创建 CV 吗？",
          a: "非常值得！最棒的 Build in Public 故事都从 $0 开始。现在抢注短链可以锁定用户名，并持续记录你的 GitHub 提交与产品迭代轨迹。",
        },
        {
          q: "自定义域名怎么配置？",
          a: "升级 Pro 或 Lifetime 后，在创作者工作台填入你的域名（例如 cv.yourname.com），添加一条 CNAME 指向 cname.vercel-dns.com 即可自动签发 HTTPS 证书。",
        },
      ]
    : [
        {
          q: "Is Stripe revenue verification safe?",
          a: "Yes. You only provide a read-only Stripe Restricted Key (rk_live_...) scoped to Subscriptions & Invoices. We compute active MRR server-side and never store customer billing details.",
        },
        {
          q: "I am still at $0 MRR — should I claim a CV?",
          a: "100%. The best build-in-public journeys start at Day 1. Locking your handle now lets you showcase your GitHub shipping streak, experiments, and first dollar milestone.",
        },
        {
          q: "How do custom domains work?",
          a: "Upgrade to Pro or Lifetime, enter your domain in Maker Studio (e.g. cv.yourname.com), and point a CNAME record to cname.vercel-dns.com for automatic SSL.",
        },
      ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      {/* Header */}
      <div className="mx-auto max-w-2xl text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <Sparkles className="h-3.5 w-3.5" />
          <span>
            {isZh
              ? "专为独立开发者设计的透明定价"
              : "Simple, Indie-Friendly Pricing"}
          </span>
        </div>

        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-zinc-950 sm:text-5xl dark:text-white">
          {isZh
            ? "核心履历永久免费，成长后再升级"
            : "Free forever to ship. Upgrade as you grow."}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-zinc-400">
          {isZh
            ? "从第 1 天就开始用 Proof-of-Work 积累信任。需要自定义域名、去水印和深度访客分析时再一键升级。"
            : "Start building proof-of-work trust from day one. Upgrade anytime for custom domains, white-label CVs, and conversion analytics."}
        </p>

        {/* Billing Toggle */}
        <div className="mt-7 inline-flex items-center rounded-2xl border border-zinc-200 bg-zinc-100 p-1 dark:border-white/10 dark:bg-white/[0.04]">
          <button
            type="button"
            onClick={() => setCycle("monthly")}
            className={cn(
              "rounded-xl px-4 py-1.5 text-xs font-semibold transition-colors",
              cycle === "monthly"
                ? "bg-white text-zinc-950 shadow-sm dark:bg-zinc-900 dark:text-white"
                : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
            )}
          >
            {isZh ? "按月付费" : "Monthly"}
          </button>
          <button
            type="button"
            onClick={() => setCycle("yearly")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-semibold transition-colors",
              cycle === "yearly"
                ? "bg-white text-zinc-950 shadow-sm dark:bg-zinc-900 dark:text-white"
                : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
            )}
          >
            <span>{isZh ? "按年付费" : "Yearly"}</span>
            <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
              -45%
            </span>
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={cn(
            "mx-auto mt-6 max-w-2xl rounded-2xl border px-4 py-3 text-center text-xs font-medium",
            notice.type === "err"
              ? "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300"
              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200"
          )}
        >
          {notice.text}
        </div>
      )}

      {/* 3-Column Cards */}
      <div className="mt-10 grid gap-5 lg:grid-cols-3">
        {/* Free */}
        <div className="flex flex-col justify-between rounded-3xl border border-zinc-200 bg-white p-7 shadow-sm dark:border-white/[0.08] dark:bg-[#0B0B0F]">
          <div>
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {isZh ? "基础版" : "Starter"}
              </span>
              <Zap className="h-4 w-4 text-zinc-400" />
            </div>
            <div className="mt-4 flex items-baseline gap-1.5">
              <span className="font-mono text-4xl font-extrabold text-zinc-950 dark:text-white">
                $0
              </span>
              <span className="text-xs text-zinc-500">
                {isZh ? "/ 永久免费" : "/ forever"}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              {isZh
                ? "适合所有刚开始 Build in Public 的独立开发者。"
                : "Everything you need to launch a verified Proof-of-Work CV."}
            </p>

            <ul className="mt-6 space-y-2.5">
              {freeFeatures.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-xs text-zinc-700 dark:text-zinc-300"
                >
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <Link
            href="/dashboard"
            className="mt-8 inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 text-xs font-bold text-zinc-900 transition-colors hover:bg-zinc-100 dark:border-white/15 dark:bg-white/[0.05] dark:text-white dark:hover:bg-white/10"
          >
            <span>{isZh ? "免费开始制作" : "Start Free"}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Pro */}
        <div className="relative flex flex-col justify-between rounded-3xl border-2 border-emerald-500 bg-white p-7 shadow-[0_0_40px_rgba(16,185,129,0.12)] dark:bg-[#0B0B0F]">
          <div className="absolute -top-3 right-6 rounded-full bg-emerald-500 px-3 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-950">
            {isZh ? "最受欢迎" : "Most Popular"}
          </div>

          <div>
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Pro Maker
              </span>
              <Globe className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="mt-4 flex items-baseline gap-1.5">
              <span className="font-mono text-4xl font-extrabold text-zinc-950 dark:text-white">
                {cycle === "yearly" ? "$59" : "$9"}
              </span>
              <span className="text-xs text-zinc-500">
                {cycle === "yearly"
                  ? isZh
                    ? "/ 年（约 $4.9/月）"
                    : "/ year ($4.9/mo)"
                  : isZh
                    ? "/ 月"
                    : "/ month"}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              {isZh
                ? "适合有上线产品、希望把履历变成独立转化主页的开发者。"
                : "For shipping founders turning their CV into a branded conversion hub."}
            </p>

            <ul className="mt-6 space-y-2.5">
              {proFeatures.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-xs text-zinc-800 dark:text-zinc-200"
                >
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={() => handleCheckout(cycle)}
            disabled={loadingPlan !== null}
            className="mt-8 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-500 text-xs font-bold text-zinc-950 shadow-[0_0_24px_rgba(16,185,129,0.3)] transition-colors hover:bg-emerald-400 disabled:opacity-50"
          >
            {loadingPlan === cycle ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>
              {isZh
                ? cycle === "yearly"
                  ? "升级 Pro 年付 ($59/年)"
                  : "升级 Pro 月付 ($9/月)"
                : cycle === "yearly"
                  ? "Upgrade to Pro Yearly"
                  : "Upgrade to Pro Monthly"}
            </span>
          </button>
        </div>

        {/* Lifetime */}
        <div className="flex flex-col justify-between rounded-3xl border border-amber-500/40 bg-gradient-to-b from-amber-500/[0.06] to-white p-7 shadow-sm dark:from-amber-500/[0.08] dark:to-[#0B0B0F]">
          <div>
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                {isZh ? "早鸟终身买断" : "Early Bird Lifetime"}
              </span>
              <Crown className="h-4 w-4 text-amber-500" />
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="font-mono text-4xl font-extrabold text-zinc-950 dark:text-white">
                $79
              </span>
              <span className="font-mono text-xs text-zinc-400 line-through">
                $149
              </span>
              <span className="text-xs text-zinc-500">
                {isZh ? "一次付清" : "one-time"}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              {isZh
                ? "限量前 100 位早鸟独立开发者，一次支付永久解锁全部 Pro 功能。"
                : "Limited to the first 100 makers. Pay once, own Pro forever."}
            </p>

            <ul className="mt-6 space-y-2.5">
              {lifetimeFeatures.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-xs text-zinc-800 dark:text-zinc-200"
                >
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={() => handleCheckout("lifetime")}
            disabled={loadingPlan !== null}
            className="mt-8 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-zinc-950 text-xs font-bold text-white transition-colors hover:bg-zinc-800 disabled:opacity-50 dark:bg-amber-400 dark:text-zinc-950 dark:hover:bg-amber-300"
          >
            {loadingPlan === "lifetime" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Crown className="h-3.5 w-3.5" />
            )}
            <span>
              {isZh ? "抢购早鸟终身版 ($79)" : "Claim Lifetime Pass ($79)"}
            </span>
          </button>
        </div>
      </div>

      {/* High-ROI One-Time Growth Add-ons */}
      <div className="mt-12">
        <div className="text-center">
          <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-amber-500">
            {isZh ? "按需单次付费 · 无订阅压力" : "ONE-TIME GROWTH BOOSTERS"}
          </span>
          <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-zinc-950 dark:text-white">
            {isZh ? "新品冷启动 / 项目出售加速包" : "Launch, Promote, or Exit Faster"}
          </h2>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <Link
            href="/sponsor"
            className="group flex flex-col justify-between rounded-3xl border border-amber-500/35 bg-white p-6 transition-all hover:border-amber-400 dark:bg-[#0B0B0F]"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-bold uppercase text-amber-500">
                  FEATURED SLOT
                </span>
                <span className="font-mono text-lg font-extrabold text-zinc-950 dark:text-white">
                  $49<span className="text-xs font-normal text-zinc-500">/wk</span>
                </span>
              </div>
              <h3 className="mt-2 text-base font-bold text-zinc-950 dark:text-white">
                {isZh ? "首页 + 每日雷达精选推广位" : "Homepage & Radar Featured Slot"}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                {isZh
                  ? "自助选排期，付款后自动上架首页黄金位 + 每日雷达头部 + DoFollow 外链。"
                  : "Self-serve booking with instant activation on homepage, Daily Radar & DoFollow SEO backlink."}
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1 font-mono text-xs font-bold text-amber-500 group-hover:underline">
              <span>{isZh ? "前往预订排期" : "Book Slot"}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          </Link>

          <Link
            href="/launch"
            className="group flex flex-col justify-between rounded-3xl border border-emerald-500/35 bg-white p-6 transition-all hover:border-emerald-400 dark:bg-[#0B0B0F]"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-bold uppercase text-emerald-500">
                  LAUNCH KIT & DFY
                </span>
                <span className="font-mono text-lg font-extrabold text-zinc-950 dark:text-white">
                  $19–$49
                </span>
              </div>
              <h3 className="mt-2 text-base font-bold text-zinc-950 dark:text-white">
                {isZh ? "60+ 导航站代提交 & 发布工具包" : "50+ Directory Submission & Launch Kit"}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                {isZh
                  ? "免费使用 60+ 高 DR 清单 + 6 平台 AI 文案 + PH 1270×760 海报；$49 帮你在 72h 内代提交 50+ 站。"
                  : "Free 60+ directory tracker + 6-platform AI copy + PH poster, or $49 Done-For-You 50+ submission."}
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1 font-mono text-xs font-bold text-emerald-500 group-hover:underline">
              <span>{isZh ? "打开 Launch Kit" : "Open Launch Kit"}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          </Link>

          <div className="flex flex-col justify-between rounded-3xl border border-cyan-500/35 bg-white p-6 dark:bg-[#0B0B0F]">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-bold uppercase text-cyan-500">
                  EXIT ACCELERATOR
                </span>
                <span className="font-mono text-lg font-extrabold text-zinc-950 dark:text-white">
                  $29<span className="text-xs font-normal text-zinc-500"> / listing</span>
                </span>
              </div>
              <h3 className="mt-2 text-base font-bold text-zinc-950 dark:text-white">
                {isZh ? "Micro-SaaS 待售尽调页置顶加速" : "Micro-SaaS Sale Data Room Boost"}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                {isZh
                  ? "金色 Featured Deal 徽章 + /for-sale 广场置顶 30 天 + 每日雷达推送 + 0% 成交佣金。"
                  : "Gold Featured Deal badge, 30-day top placement on /for-sale, Daily Radar push & 0% commission."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCheckout("sale_boost")}
              disabled={loadingPlan !== null}
              className="mt-5 inline-flex items-center gap-1 font-mono text-xs font-bold text-cyan-500 hover:underline disabled:opacity-50"
            >
              <span>{isZh ? "立即加速我的待售项目 →" : "Boost My Listing →"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Trust Strip */}
      <div className="mt-10 grid gap-4 rounded-3xl border border-zinc-200 bg-zinc-50/80 p-6 sm:grid-cols-3 dark:border-white/[0.08] dark:bg-white/[0.02]">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
          <div>
            <h3 className="text-xs font-bold text-zinc-950 dark:text-white">
              {isZh ? "只读 Stripe 核验" : "Read-Only Stripe Verification"}
            </h3>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
              {isZh
                ? "绝不触碰资金或敏感账单，随时可撤销 Key。"
                : "Never touches payouts or customer PII. Revoke anytime."}
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <BarChart3 className="mt-0.5 h-5 w-5 shrink-0 text-cyan-500" />
          <div>
            <h3 className="text-xs font-bold text-zinc-950 dark:text-white">
              {isZh ? "轻量隐私友好分析" : "Privacy-First Analytics"}
            </h3>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
              {isZh
                ? "无侵入 Cookie，直接追踪主页浏览与产品转化点击。"
                : "Zero intrusive cookies. Track profile views & outbound product clicks."}
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Globe className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
          <div>
            <h3 className="text-xs font-bold text-zinc-950 dark:text-white">
              {isZh ? "随时取消或导出" : "Cancel or Export Anytime"}
            </h3>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
              {isZh
                ? "订阅无锁定，你的履历与数据完全属于你自己。"
                : "No lock-in. Your maker profile and data stay yours."}
            </p>
          </div>
        </div>
      </div>

      {/* FAQ */}
      <div className="mx-auto mt-14 max-w-3xl">
        <h2 className="text-center text-xl font-bold text-zinc-950 dark:text-white">
          {isZh ? "常见问题" : "Frequently Asked Questions"}
        </h2>
        <div className="mt-6 space-y-3">
          {faqs.map((faq) => (
            <div
              key={faq.q}
              className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-white/[0.08] dark:bg-[#0B0B0F]"
            >
              <h3 className="text-sm font-bold text-zinc-950 dark:text-white">
                {faq.q}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                {faq.a}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
