"use client";

import React, { useEffect, useState } from "react";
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
      if (res.status === 401) {
        try {
          sessionStorage.setItem("ihcv_pending_checkout", plan);
        } catch {
          // ignore
        }
        window.dispatchEvent(new Event("ihcv:open-auth"));
        setNotice({
          type: "info",
          text: isZh
            ? "请先登录账号，登录完成后会自动为你拉起收银台并秒开通权益。"
            : "Please sign in first — checkout will resume automatically once you're signed in.",
        });
      } else if (!res.ok) {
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

  useEffect(() => {
    const validPlans = new Set([
      "monthly",
      "yearly",
      "lifetime",
      "sale_boost",
      "launch_kit",
      "dfy_submit",
    ]);
    const urlPlan = new URLSearchParams(window.location.search).get("checkout");
    let pending: string | null = urlPlan;
    if (!pending) {
      try {
        pending = sessionStorage.getItem("ihcv_pending_checkout");
      } catch {
        pending = null;
      }
    }
    if (pending && validPlans.has(pending)) {
      try {
        sessionStorage.removeItem("ihcv_pending_checkout");
      } catch {
        // ignore
      }
      void handleCheckout(
        pending as
          | "monthly"
          | "yearly"
          | "lifetime"
          | "sale_boost"
          | "launch_kit"
          | "dfy_submit"
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const freeFeatures = isZh
    ? [
        "永久免费 indiehackers.cv/你的名字 短链 + Minimal 经典主题",
        "24 课全站正文免费读 + Lv.1–Lv.2 实操模板 + 前 20 个高权重导航站",
        "独立开发 Agent 每日 10 次问答 + 每日 2 次 6 平台 AI 首发文案 / 外链检测",
        "Stripe 手动一次性 MRR 验真 + GitHub 热力图 + 早鸟 Waitlist 收集",
        "3 篇旗舰创始人深度拆解 + 7 天访客来源归因统计",
      ]
    : [
        "Free forever indiehackers.cv/you vanity URL + Minimal theme",
        "All 24 roadmap lessons + Lv.1–Lv.2 templates + top 20 launch directories",
        "Indie Agent 10/day + 2/day AI launch copy packs & DoFollow checks",
        "Manual one-time Stripe MRR verify + GitHub heatmap + MVP Waitlist",
        "3 flagship founder playbooks + 7-day referrer traffic attribution",
      ];

  const proFeatures = isZh
    ? [
        "解锁全部 Pro 专属 CV 皮肤（Obsidian Dark / Warm Paper）+ 去除水印 + 自定义域名",
        "解锁全部 24+ 创始人深度拆解 & 每日 AI 新增盈利项目打法",
        "解锁 24 课 Lv.3–Lv.6 全套代码/SOP 模板 + 全部 60+ 导航站 & CSV 导出",
        "独立开发 Agent（含 Tavily 实时联网）+ 6 平台 AI 文案 + 外链巡检全部无限次",
        "Stripe AES-256 加密自动周同步 + 每周五自动战报机（邮件 & Telegram 直推）",
        "6 大支付平台收入验真（Stripe / Creem / Paddle 等）+ 优先曝光位",
      ]
    : [
        "Unlock Pro CV themes (Obsidian Dark / Warm Paper) + white-label + custom domain",
        "Unlock all 24+ deep founder growth playbooks & daily curated teardowns",
        "Unlock Lv.3–Lv.6 copy-paste code/SOP templates + all 60+ directories & CSV",
        "Unlimited Indie Agent (+ Tavily live web research), AI launch copy & backlink checks",
        "AES-256 encrypted weekly Stripe auto-sync + Friday Auto-Digest (Email & Telegram)",
        "6 payment verifiers (Stripe, Creem, Paddle & more) + priority directory placement",
      ];

  const lifetimeFeatures = isZh
    ? [
        "早鸟一次付清 $39，终身享有全部 Pro 权益（零续费）",
        "无限次独立开发 Agent + 未来所有新工具箱与战报模板",
        "专属「Early Maker #1–100」金色认证徽章",
        "免费赠送 1 次项目置顶 / 待售尽调页加速曝光",
        "直接进入创始人 Build in Public 优先级反馈通道",
      ]
    : [
        "One-time $39 Early Bird — all Pro features forever, zero recurring fees",
        "Unlimited Indie Agent + all future toolkit & digest templates",
        "Exclusive Early Maker #1–100 gold badge on your CV",
        "Includes 1 free Featured / Sale Data Room boost",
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
              -52%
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
        <div className="relative flex flex-col justify-between rounded-3xl border border-emerald-500/40 bg-white p-7 shadow-sm dark:bg-[#0B0B0F]">
          <div>
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Pro Maker
              </span>
              <Globe className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="mt-4 flex items-baseline gap-1.5">
              <span className="font-mono text-4xl font-extrabold text-zinc-950 dark:text-white">
                {cycle === "yearly" ? "$29" : "$5"}
              </span>
              <span className="text-xs text-zinc-500">
                {cycle === "yearly"
                  ? isZh
                    ? "/ 年（约 $2.42/月 · 省 52%）"
                    : "/ year ($2.42/mo · Save 52%)"
                  : isZh
                    ? "/ 月"
                    : "/ month"}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              {isZh
                ? "适合有上线产品、需要无限 Agent 与深度拆解的独立开发者。"
                : "For shipping founders needing unlimited Agent, deep playbooks & custom domain."}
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
            className="mt-8 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-500 text-xs font-bold text-zinc-950 shadow-[0_0_24px_rgba(16,185,129,0.25)] transition-colors hover:bg-emerald-400 disabled:opacity-50"
          >
            {loadingPlan === cycle ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>
              {isZh
                ? cycle === "yearly"
                  ? "升级 Pro 年付 ($29/年)"
                  : "升级 Pro 月付 ($5/月)"
                : cycle === "yearly"
                  ? "Upgrade to Pro Yearly ($29/yr)"
                  : "Upgrade to Pro Monthly ($5/mo)"}
            </span>
          </button>
        </div>

        {/* Lifetime */}
        <div className="relative flex flex-col justify-between rounded-3xl border-2 border-amber-500 bg-gradient-to-b from-amber-500/[0.08] to-white p-7 shadow-[0_0_40px_rgba(245,158,11,0.12)] dark:from-amber-500/[0.1] dark:to-[#0B0B0F]">
          <div className="absolute -top-3 right-6 rounded-full bg-amber-400 px-3 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-950">
            {isZh ? "最超值 · 限时早鸟" : "Best Value · Early Bird"}
          </div>
          <div>
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                {isZh ? "早鸟终身买断" : "Early Bird Lifetime"}
              </span>
              <Crown className="h-4 w-4 text-amber-500" />
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="font-mono text-4xl font-extrabold text-zinc-950 dark:text-white">
                $39
              </span>
              <span className="font-mono text-xs text-zinc-400 line-through">
                $99
              </span>
              <span className="text-xs text-zinc-500">
                {isZh ? "一次付清" : "one-time"}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              {isZh
                ? "限量前 100 位早鸟独立开发者，仅比年付多 $10 直接买断终身 Pro。"
                : "Limited to the first 100 makers — just $10 above yearly to own Pro forever."}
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
              {isZh ? "抢购早鸟终身版 ($39)" : "Claim Lifetime Pass ($39)"}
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
                  $19<span className="text-xs font-normal text-zinc-500">/wk</span>
                </span>
              </div>
              <h3 className="mt-2 text-base font-bold text-zinc-950 dark:text-white">
                {isZh ? "首页黄金精选推广位" : "Homepage Featured Indie Slot"}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                {isZh
                  ? "自助选排期，Stripe 付款后自动上架首页黄金位 + 永久 DoFollow 外链。"
                  : "Self-serve booking with instant activation on the homepage & permanent DoFollow SEO backlink."}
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
                  $19–$39
                </span>
              </div>
              <h3 className="mt-2 text-base font-bold text-zinc-950 dark:text-white">
                {isZh ? "60+ 导航站代提交 & 发布工具包" : "50+ Directory Submission & Launch Kit"}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                {isZh
                  ? "免费使用 60+ 高 DR 清单 + 6 平台 AI 文案 + PH 1270×760 海报；$39 帮你在 72h 内代提交 50+ 站。"
                  : "Free 60+ directory tracker + 6-platform AI copy + PH poster, or $39 Done-For-You 50+ submission."}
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
                  ? "金色 Featured Deal 徽章 + /for-sale 广场置顶 30 天 + 0% 成交佣金。"
                  : "Gold Featured Deal badge, 30-day top placement on /for-sale & 0% commission."}
              </p>
            </div>
            <Link
              href="/dashboard"
              className="mt-5 inline-flex items-center gap-1 font-mono text-xs font-bold text-cyan-500 hover:underline"
            >
              <span>{isZh ? "去工作台选择待售项目加速 →" : "Select Product in Studio →"}</span>
            </Link>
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
