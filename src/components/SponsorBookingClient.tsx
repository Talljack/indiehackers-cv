"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ExternalLink,
  Flame,
  Globe,
  Loader2,
  Megaphone,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import type { SponsorSlotItem } from "@/types/profile";
import { cn } from "@/lib/utils";

export function SponsorBookingClient({
  activeSlots,
  maxSlots = 4,
}: {
  activeSlots: SponsorSlotItem[];
  maxSlots?: number;
}) {
  const { locale } = useI18n();
  const isZh = locale === "zh";
  const searchParams = useSearchParams();
  const booked = searchParams.get("booked");

  const [slotType, setSlotType] = useState<"sponsor_week" | "sponsor_month">(
    "sponsor_week"
  );
  const [productName, setProductName] = useState("");
  const [icon, setIcon] = useState("🚀");
  const [tagline, setTagline] = useState("");
  const [url, setUrl] = useState("");
  const [badgeText, setBadgeText] = useState("FEATURED");
  const [contactEmail, setContactEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<{
    type: "ok" | "info" | "err";
    text: string;
  } | null>(null);

  const available = Math.max(0, maxSlots - activeSlots.length);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setNotice(null);
    try {
      const normalizedUrl = url.startsWith("http") ? url : `https://${url}`;
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan: slotType,
          email: contactEmail,
          sponsor: {
            productName,
            tagline,
            url: normalizedUrl,
            icon: icon || "🚀",
            badgeText: badgeText || "SPONSOR",
            contactEmail,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({
          type: "err",
          text: data.error || "Failed to start checkout.",
        });
      } else if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else {
        setNotice({
          type: "info",
          text: isZh
            ? `已为你保留推广位草稿（${productName}）！配置 CREEM_API_KEY 或 STRIPE_SECRET_KEY 环境变量后，付款成功即可自动上架首页与每日雷达。`
            : data.message,
        });
      }
    } catch {
      setNotice({
        type: "err",
        text: isZh ? "网络异常，请重试。" : "Network error starting checkout.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>{isZh ? "返回首页" : "Back to Home"}</span>
      </Link>

      {booked && (
        <div className="mt-5 flex items-center gap-2.5 rounded-2xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-xs font-semibold text-emerald-700 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
          <span>
            {isZh
              ? "推广位付款已收到！Webhook 核验完成后你的产品将在数秒内自动上架首页与每日雷达。"
              : "Payment received! Your Featured Indie Slot will go live automatically on the homepage & Daily Radar within seconds."}
          </span>
        </div>
      )}

      {/* Hero */}
      <div className="mt-5 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/35 bg-amber-500/10 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-300">
            <Megaphone className="h-3.5 w-3.5" />
            <span>
              {isZh
                ? `本周剩余 ${available} / ${maxSlots} 个首页精选坑位`
                : `${available} of ${maxSlots} Featured Slots Open This Week`}
            </span>
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-zinc-950 sm:text-4xl dark:text-white">
            {isZh
              ? "自助预订首页精选推广位"
              : "Book a Self-Serve Featured Indie Slot"}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            {isZh
              ? "直接触达全球独立开发者、SaaS 早期付费用户与微收购买家。Stripe 付款后全自动上架首页第一排原生精选位 + 周刊推荐 + 永久 DoFollow SEO 外链。"
              : "Put your product in front of active indie founders, early adopters, and micro-SaaS buyers. Auto-published right to the prime above-the-fold homepage slot + weekly digest + permanent DoFollow SEO link."}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {[
              {
                label: isZh ? "核心投放位" : "Placement",
                val: isZh ? "首页第一排原生条" : "Above-the-Fold Row",
              },
              {
                label: isZh ? "SEO 权重" : "SEO Value",
                val: "DoFollow Backlink",
              },
              {
                label: isZh ? "核心受众" : "Audience",
                val: isZh ? "SaaS / iOS / AI 开发者" : "SaaS & AI Builders",
              },
              {
                label: isZh ? "上架速度" : "Go-Live",
                val: isZh ? "付款后 10 秒自动上线" : "Instant Post-Checkout",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-zinc-200 bg-white px-3.5 py-2.5 dark:border-white/[0.08] dark:bg-[#0B0B0F]"
              >
                <div className="font-mono text-[10px] uppercase text-zinc-500">
                  {item.label}
                </div>
                <div className="mt-0.5 text-xs font-bold text-zinc-950 dark:text-white">
                  {item.val}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main 2-column grid */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        {/* Left: Booking Form */}
        <form
          onSubmit={handleBook}
          className="space-y-4 rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm lg:col-span-7 dark:border-white/[0.08] dark:bg-[#0B0B0F]"
        >
          {/* Duration toggle */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setSlotType("sponsor_week")}
              className={cn(
                "rounded-2xl border p-4 text-left transition-all",
                slotType === "sponsor_week"
                  ? "border-amber-500 bg-amber-500/10 ring-1 ring-amber-500/40"
                  : "border-zinc-200 bg-zinc-50 hover:border-zinc-300 dark:border-white/10 dark:bg-white/[0.02]"
              )}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-bold uppercase text-amber-600 dark:text-amber-300">
                  {isZh ? "7 天冲刺位" : "7-Day Sprint"}
                </span>
                <Flame className="h-4 w-4 text-amber-500" />
              </div>
              <div className="mt-1.5 font-mono text-2xl font-extrabold text-zinc-950 dark:text-white">
                $19
                <span className="text-xs font-normal text-zinc-500"> / wk</span>
              </div>
              <p className="mt-1 text-[11px] text-zinc-500">
                {isZh ? "适合新品上线冲榜 / 冷启动测转化" : "Ideal for new launches & quick traffic"}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setSlotType("sponsor_month")}
              className={cn(
                "rounded-2xl border p-4 text-left transition-all",
                slotType === "sponsor_month"
                  ? "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/40"
                  : "border-zinc-200 bg-zinc-50 hover:border-zinc-300 dark:border-white/10 dark:bg-white/[0.02]"
              )}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-bold uppercase text-emerald-600 dark:text-emerald-300">
                  {isZh ? "30 天包月 · 省 25%" : "30-Day Run · Save 25%"}
                </span>
                <Sparkles className="h-4 w-4 text-emerald-500" />
              </div>
              <div className="mt-1.5 font-mono text-2xl font-extrabold text-zinc-950 dark:text-white">
                $59
                <span className="text-xs font-normal text-zinc-500"> / mo</span>
              </div>
              <p className="mt-1 text-[11px] text-zinc-500">
                {isZh ? "持续首页品牌曝光 + 实时点击统计" : "Sustained homepage growth + live click stats"}
              </p>
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-12">
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                Icon
              </label>
              <input
                type="text"
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                maxLength={4}
                className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-center text-lg dark:border-white/10 dark:bg-black/50"
              />
            </div>
            <div className="sm:col-span-6">
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                {isZh ? "产品名称 *" : "Product Name *"}
              </label>
              <input
                type="text"
                required
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="EchoType / ShipKit"
                className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-950 focus:border-amber-500/60 focus:outline-none dark:border-white/10 dark:bg-black/50 dark:text-white"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                {isZh ? "角标" : "Badge"}
              </label>
              <input
                type="text"
                value={badgeText}
                onChange={(e) => setBadgeText(e.target.value)}
                maxLength={14}
                placeholder="NEW"
                className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 font-mono text-xs uppercase text-zinc-950 focus:border-amber-500/60 focus:outline-none dark:border-white/10 dark:bg-black/50 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              {isZh ? "一句话卖点 *" : "One-Line Pitch *"}
            </label>
            <input
              type="text"
              required
              maxLength={140}
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder={
                isZh
                  ? "例如：面向出海开发者的 AI 语音输入与多语言笔记工具"
                  : "e.g., Ship production SaaS analytics in 3 lines of code"
              }
              className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-950 focus:border-amber-500/60 focus:outline-none dark:border-white/10 dark:bg-black/50 dark:text-white"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                {isZh ? "落地页网址（DoFollow） *" : "Landing Page URL (DoFollow) *"}
              </label>
              <input
                type="url"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://yourproduct.com"
                className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 font-mono text-xs text-zinc-950 focus:border-amber-500/60 focus:outline-none dark:border-white/10 dark:bg-black/50 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                {isZh ? "收据与上线通知邮箱 *" : "Receipt & Confirmation Email *"}
              </label>
              <input
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="founder@yourproduct.com"
                className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 font-mono text-xs text-zinc-950 focus:border-amber-500/60 focus:outline-none dark:border-white/10 dark:bg-black/50 dark:text-white"
              />
            </div>
          </div>

          {notice && (
            <div
              className={cn(
                "rounded-2xl border px-4 py-3 text-xs font-medium",
                notice.type === "err"
                  ? "border-red-500/35 bg-red-500/10 text-red-600 dark:text-red-300"
                  : "border-emerald-500/35 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200"
              )}
            >
              {notice.text}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 text-sm font-bold text-zinc-950 shadow-[0_0_24px_rgba(245,158,11,0.28)] transition-colors hover:bg-amber-300 disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Megaphone className="h-4 w-4" />
            )}
            <span>
              {slotType === "sponsor_month"
                ? isZh
                  ? "立即支付 $59 · 锁定 30 天精选位"
                  : "Pay $59 · Activate 30-Day Featured Slot"
                : isZh
                  ? "立即支付 $19 · 锁定 7 天精选位"
                  : "Pay $19 · Activate 7-Day Featured Slot"}
            </span>
          </button>
        </form>

        {/* Right: Live Card Preview & Perks */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-white/[0.08] dark:bg-[#0B0B0F]">
            <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-amber-500">
              {isZh ? "实时首页卡片预览" : "LIVE HOMEPAGE CARD PREVIEW"}
            </div>

            <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/[0.05] p-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-xl">
                  {icon || "🚀"}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-bold text-zinc-950 dark:text-white">
                      {productName || (isZh ? "你的产品名" : "Your Product")}
                    </span>
                    <span className="shrink-0 rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">
                      {badgeText || "FEATURED"}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-xs text-zinc-600 dark:text-zinc-400">
                    {tagline ||
                      (isZh
                        ? "这里将展示你的一句话核心卖点，点击直接跳转官网并传递 DoFollow 权重。"
                        : "Your sharp one-line pitch appears here with a direct DoFollow link.")}
                  </p>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-amber-500" />
            </div>

            <ul className="mt-5 space-y-2.5 border-t border-zinc-100 pt-4 dark:border-white/[0.07]">
              {(isZh
                ? [
                    "首页「独立产品精选位」全天展示 + 实时点击计数",
                    "紧贴高意向独立开发者 MRR 排行榜下方，精准曝光",
                    "直接 DoFollow 外部链接，助力新域名 SEO 权重提升",
                    "Stripe 实时收款，付款后 Webhook 秒级自动上架零等待",
                  ]
                : [
                    "Featured card on indiehackers.cv homepage with live click tracking",
                    "High-intent placement right beside the Verified Maker Leaderboard",
                    "Direct DoFollow backlink to boost domain rating & indexing",
                    "Instant automated activation via Stripe Checkout",
                  ]
              ).map((perk) => (
                <li
                  key={perk}
                  className="flex items-start gap-2 text-xs text-zinc-700 dark:text-zinc-300"
                >
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  <span>{perk}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center">
            {[
              { icon: Globe, label: isZh ? "DoFollow 外链" : "DoFollow SEO" },
              { icon: TrendingUp, label: isZh ? "榜单精准曝光" : "Leaderboard Reach" },
              { icon: ShieldCheck, label: isZh ? "付款自动上架" : "Instant Live" },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-zinc-200 bg-white p-3 dark:border-white/[0.08] dark:bg-[#0B0B0F]"
              >
                <item.icon className="mx-auto h-4 w-4 text-emerald-500" />
                <div className="mt-1.5 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                  {item.label}
                </div>
              </div>
            ))}
          </div>

          {activeSlots.length > 0 && (
            <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-white/[0.08] dark:bg-[#0B0B0F]">
              <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                {isZh ? "当前在投独立产品" : "CURRENTLY FEATURED"}
              </div>
              <div className="mt-2.5 space-y-2">
                {activeSlots.map((slot) => (
                  <a
                    key={slot.id}
                    href={slot.url}
                    target="_blank"
                    rel="noopener"
                    className="flex items-center justify-between rounded-xl border border-zinc-100 bg-zinc-50 px-3 py-2 text-xs hover:border-emerald-500/40 dark:border-white/[0.06] dark:bg-white/[0.03]"
                  >
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {slot.icon} {slot.productName}
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 text-zinc-400" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
