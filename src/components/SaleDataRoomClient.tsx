"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Lock,
  Send,
  Share2,
  ShieldCheck,
  Tag,
  TrendingUp,
} from "lucide-react";
import type { MakerProduct, MakerProfile } from "@/types/profile";
import { useI18n } from "@/lib/i18n/context";
import { ProductIcon } from "@/components/ProductIcon";
import { cn, formatMrr, slugifyUsername } from "@/lib/utils";

function parseAskingUsd(asking?: string): number | null {
  if (!asking) return null;
  const m = asking.replace(/,/g, "").match(/(\d+(?:\.\d+)?)\s*([km])?/i);
  if (!m) return null;
  let val = Number(m[1]);
  if (m[2]?.toLowerCase() === "k") val *= 1000;
  if (m[2]?.toLowerCase() === "m") val *= 1_000_000;
  return Number.isFinite(val) && val > 0 ? val : null;
}

export function SaleDataRoomClient({
  maker,
  product,
}: {
  maker: MakerProfile;
  product: MakerProduct;
}) {
  const { locale, tText } = useI18n();
  const isZh = locale === "zh";

  const productSlug = product.slug || slugifyUsername(product.name) || "product";
  const isApiVerified =
    Boolean(product.saleVerified) || maker.revenueSource !== "public_reported";
  const mrr = product.mrr || 0;
  const arr = mrr * 12;
  const askingNum = parseAskingUsd(product.askingPrice);
  const multipleLabel =
    askingNum && arr > 0
      ? `${(askingNum / arr).toFixed(1)}x ARR`
      : arr > 0
        ? "3.0x ARR Est."
        : "Open to Offers";

  const profitMargin =
    typeof product.profitMargin === "number" ? product.profitMargin : null;
  const refundRate =
    typeof product.refundRate === "number" ? product.refundRate : null;
  const newSubs30d =
    typeof product.newSubs30d === "number" ? product.newSubs30d : null;
  const monthlyVisitors =
    typeof product.monthlyVisitors === "number"
      ? product.monthlyVisitors
      : null;

  const hasVerifiedHistory =
    Array.isArray(product.revenueHistory) && product.revenueHistory.length >= 2;
  const revenueHistory = hasVerifiedHistory ? product.revenueHistory! : [];
  const maxBar = Math.max(...revenueHistory.map((r) => r.revenue), 1);

  const ogSaleUrl = `/api/og/sale?product=${encodeURIComponent(product.name)}&username=${encodeURIComponent(maker.username)}&slug=${encodeURIComponent(productSlug)}&asking=${encodeURIComponent(product.askingPrice || formatMrr(Math.max(arr * 3, 15000)))}&mrr=${mrr}${profitMargin !== null ? `&margin=${profitMargin}` : ""}&multiple=${encodeURIComponent(multipleLabel)}&verified=${isApiVerified}`;

  const [copiedLink, setCopiedLink] = useState(false);
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [buyerSocial, setBuyerSocial] = useState("");
  const [budget, setBudget] = useState(product.askingPrice || "$15k - $50k");
  const [fundingType, setFundingType] = useState<
    "bootstrapped" | "fund" | "company"
  >("bootstrapped");
  const [message, setMessage] = useState("");
  const [ndaAccepted, setNdaAccepted] = useState(false);
  const [sending, setSending] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const handleCopySaleUrl = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleShareX = () => {
    const text = `${product.name} is listed for acquisition (${formatMrr(mrr)}/mo MRR · Asking ${product.askingPrice || multipleLabel}) — Verified Data Room & NDA inquiry:`;
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(window.location.href)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const handleSubmitOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ndaAccepted) {
      setStatusMsg({
        type: "err",
        text: isZh
          ? "请先勾选简易保密协议（NDA）以过滤无效询价。"
          : "Please accept the mutual confidentiality NDA before submitting.",
      });
      return;
    }
    setSending(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profileUsername: maker.username,
          senderName: buyerName,
          senderEmail: buyerEmail,
          intent: "acquire",
          budget,
          message,
          productName: product.name,
          ndaAccepted: true,
          buyerSocial,
          fundingType,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg({
          type: "err",
          text: data.error || "Failed to send acquisition inquiry.",
        });
      } else {
        setStatusMsg({
          type: "ok",
          text: isZh
            ? `已通过 NDA 核验并直达 ${maker.name} 的商机收件箱！卖家通常会通过邮件回复你的报价。`
            : `NDA-verified offer sent directly to ${maker.name}'s Maker Inbox! Expect a direct email follow-up.`,
        });
        setMessage("");
      }
    } catch {
      setStatusMsg({
        type: "err",
        text: isZh ? "网络异常，请稍后重试。" : "Network error sending offer.",
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#06070A] pb-24 text-zinc-100">
      <div className="mx-auto max-w-5xl px-4 pt-8 sm:px-6">
        {/* Top Utility Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href={`/${maker.username}`}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>
                {isZh ? `返回 ${maker.name} 主页` : `Back to ${maker.name}'s CV`}
              </span>
            </Link>
            <span className="text-zinc-700">/</span>
            <Link
              href="/for-sale"
              className="text-xs font-medium text-amber-400 hover:underline"
            >
              {isZh ? "全部待售项目" : "All For-Sale Deals"}
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopySaleUrl}
              aria-label="Copy sale link"
              title={isZh ? "复制尽调页链接" : "Copy Data Room URL"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-zinc-300 hover:border-amber-400/50 hover:text-white"
            >
              {copiedLink ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
            <a
              href={ogSaleUrl}
              download={`${productSlug}-for-sale.png`}
              aria-label="Download For Sale poster"
              title={isZh ? "下载挂牌出售海报 PNG" : "Download For Sale Poster"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-zinc-300 hover:border-amber-400/50 hover:text-white"
            >
              <Download className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={handleShareX}
              className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 text-xs font-bold text-zinc-950 hover:bg-amber-300"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>{isZh ? "转发挂牌卡片" : "Share Listing"}</span>
            </button>
          </div>
        </div>

        {/* Hero Deal Header */}
        <div className="mt-6 rounded-3xl border border-amber-500/30 bg-gradient-to-br from-[#13100A] via-[#0B0B0F] to-[#080C0B] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-amber-300">
              <Tag className="h-3.5 w-3.5" />
              <span>
                {isZh
                  ? "MICRO-SAAS 挂牌出售 · 尽调室"
                  : "MICRO-SAAS FOR SALE · DATA ROOM"}
              </span>
            </div>

            {isApiVerified ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 font-mono text-[11px] font-bold text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>
                  {isZh
                    ? "API 实时财务验真 · 非 P 图"
                    : "API Verified Financials · No Screenshots"}
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 font-mono text-[11px] text-zinc-300">
                <BadgeCheck className="h-3.5 w-3.5 text-zinc-400" />
                <span>
                  {isZh
                    ? "开发者自报数据（签 NDA 后可查后台）"
                    : "Founder Self-Reported (Live Read-Only Access Post-NDA)"}
                </span>
              </span>
            )}
          </div>

          <div className="mt-5 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="flex items-start gap-4">
              <ProductIcon
                icon={product.icon}
                name={product.name}
                url={product.url}
                size="lg"
                className="border border-white/10 bg-white/[0.05]"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                    {product.name}
                  </h1>
                  {product.url && (
                    <a
                      href={product.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-[11px] text-zinc-300 hover:border-emerald-400/50 hover:text-white"
                    >
                      <span>{isZh ? "访问产品" : "Live Site"}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-300">
                  {tText(product.tagline)}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-3 font-mono text-xs text-zinc-400">
                  <span>
                    {isZh ? "创始人：" : "Founder: "}
                    <Link
                      href={`/${maker.username}`}
                      className="font-semibold text-emerald-400 hover:underline"
                    >
                      {maker.name} (@{maker.username})
                    </Link>
                  </span>
                  <span>·</span>
                  <span>
                    {isZh ? `上线于 ${product.launchedYear}` : `Launched ${product.launchedYear}`}
                  </span>
                  <span>·</span>
                  <span>{isZh ? "直连卖家 0% 平台抽佣" : "0% Broker Commission"}</span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 px-5 py-3.5 text-right">
              <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-amber-300/80">
                {isZh ? "期望收购报价" : "ASKING PRICE"}
              </div>
              <div className="mt-1 font-mono text-3xl font-black text-amber-300">
                {product.askingPrice || formatMrr(Math.max(arr * 3, 15000))}
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-amber-200/80">
                {multipleLabel}
              </div>
            </div>
          </div>

          {/* 6 KPI Cards */}
          <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              {
                label: isZh ? "月收入 MRR" : "Monthly MRR",
                value: `${formatMrr(mrr)}/mo`,
                accent: "text-emerald-400",
              },
              {
                label: isZh ? "年化 ARR" : "Annualized ARR",
                value: formatMrr(arr),
                accent: "text-cyan-400",
              },
              {
                label: isZh ? "估值倍数" : "Multiple",
                value: multipleLabel,
                accent: "text-amber-300",
              },
              {
                label: isZh ? "净利润率" : "Profit Margin",
                value: profitMargin !== null ? `${profitMargin}%` : isZh ? "NDA 后披露" : "Under NDA",
                accent: "text-white",
              },
              {
                label: isZh ? "近30天新订阅" : "30d New Subs",
                value: newSubs30d !== null ? `+${newSubs30d}` : "—",
                accent: "text-emerald-300",
              },
              {
                label: isZh ? "退款率 / 月访客" : "Refund / Visitors",
                value:
                  refundRate !== null || monthlyVisitors !== null
                    ? `${refundRate !== null ? `${refundRate}%` : "—"} · ${monthlyVisitors !== null ? `${(monthlyVisitors / 1000).toFixed(1)}k` : "—"}`
                    : isZh
                      ? "NDA 后披露"
                      : "Under NDA",
                accent: "text-zinc-200",
              },
            ].map((k) => (
              <div
                key={k.label}
                className="rounded-2xl border border-white/[0.08] bg-black/40 p-3.5"
              >
                <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  {k.label}
                </div>
                <div className={cn("mt-1.5 font-mono text-base font-bold", k.accent)}>
                  {k.value}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Main 2-Column Data Room */}
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Left: 6-Month Revenue Bars + Handover Checklist + Share Card */}
          <div className="space-y-6 lg:col-span-7">
            {/* 6-Month Redacted Monthly Revenue Chart */}
            <div className="rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <TrendingUp className="h-4 w-4 text-emerald-400" />
                  <h2>
                    {isZh
                      ? "过去 6 个月收入柱状图（已脱敏）"
                      : "6-Month Redacted Monthly Revenue"}
                  </h2>
                </div>
                <span className="font-mono text-[11px] text-zinc-400">
                  USD / mo
                </span>
              </div>

              {hasVerifiedHistory ? (
                <div className="mt-6 flex h-44 items-end justify-between gap-3">
                  {revenueHistory.map((item, idx) => {
                    const pct = Math.max(
                      12,
                      Math.round((item.revenue / maxBar) * 100)
                    );
                    const isLast = idx === revenueHistory.length - 1;
                    return (
                      <div
                        key={item.month}
                        className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                      >
                        <span className="font-mono text-[10px] font-semibold text-zinc-300">
                          {formatMrr(item.revenue)}
                        </span>
                        <div
                          style={{ height: `${pct}%` }}
                          className={cn(
                            "w-full rounded-t-xl transition-all",
                            isLast
                              ? "bg-gradient-to-t from-emerald-600 to-emerald-400 shadow-[0_0_20px_rgba(52,211,153,0.3)]"
                              : "bg-emerald-500/30"
                          )}
                        />
                        <span className="font-mono text-[10px] text-zinc-500">
                          {item.month}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-5 rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-5 py-8 text-center">
                  <p className="text-xs font-medium text-zinc-300">
                    {isZh
                      ? "卖家暂未公开月度历史曲线，签署右侧 NDA 后可申请只读 Stripe / 财务报表核验。"
                      : "Monthly revenue breakdown is shared privately with verified buyers after accepting the NDA."}
                  </p>
                </div>
              )}
            </div>

            {/* Assets & Handover Package */}
            <div className="rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-6">
              <h2 className="text-sm font-bold text-white">
                {isZh
                  ? "资产交付清单与技术栈"
                  : "Included Assets & Handover Checklist"}
              </h2>
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {(isZh
                  ? [
                      "完整域名所有权转让（Push / Auth Code）",
                      "全套前后端源码仓库与部署脚本",
                      "现有客户数据库与收款账户迁移协助",
                      "交接后 30 天创始人技术答疑支持",
                    ]
                  : [
                      "Full domain ownership transfer",
                      "Complete source code repo & deployment setup",
                      "Active customer base & billing handover",
                      "30 days post-acquisition founder support",
                    ]
                ).map((item) => (
                  <div
                    key={item}
                    className="flex items-start gap-2 rounded-xl border border-white/[0.06] bg-black/30 p-3 text-xs text-zinc-300"
                  >
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              {product.handoverNotes && (
                <div className="mt-4 rounded-2xl border border-white/10 bg-black/40 p-3.5 text-xs leading-relaxed text-zinc-300">
                  <div className="mb-1 font-mono text-[10px] font-bold uppercase text-amber-300">
                    {isZh ? "卖家补充交接说明" : "Founder Handover Notes"}
                  </div>
                  {product.handoverNotes}
                </div>
              )}

              {product.techStack.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {product.techStack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] text-zinc-300"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Shareable Listing Card Preview */}
            <div className="rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-200">
                  {isZh
                    ? "挂牌分享图（发 X / V2EX / 微信群引流）"
                    : "Shareable Listing Card (X / V2EX / Communities)"}
                </span>
                <a
                  href={ogSaleUrl}
                  download={`${productSlug}-for-sale.png`}
                  className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-amber-300 hover:underline"
                >
                  <Download className="h-3 w-3" />
                  <span>PNG</span>
                </a>
              </div>
              <div className="mt-3 overflow-hidden rounded-2xl border border-white/10 bg-black">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={ogSaleUrl}
                  alt={`${product.name} for sale card`}
                  className="aspect-[1200/630] w-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Right: Anti-Tire-Kicker Qualified Buyer Form */}
          <div className="lg:col-span-5">
            <form
              onSubmit={handleSubmitOffer}
              className="sticky top-20 rounded-3xl border border-amber-500/30 bg-[#0B0B0F] p-6"
            >
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Lock className="h-4 w-4 text-amber-400" />
                <h2>
                  {isZh
                    ? "申请查看详情 / 提交收购报价"
                    : "Request Data Room & Submit Offer"}
                </h2>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                {isZh
                  ? "为过滤无效私信，请填写预算区间、身份主页并签署简易保密协议，线索将直达卖家工作台。"
                  : "To filter tire-kickers, include your budget range, public profile, and accept the simple mutual NDA."}
              </p>

              <div className="mt-4 space-y-3">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    {isZh ? "你的称呼 *" : "Your Name *"}
                  </label>
                  <input
                    type="text"
                    required
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder={isZh ? "王先生 / Alex Chen" : "Alex Chen"}
                    className="mt-1 h-9 w-full rounded-xl border border-white/10 bg-black/50 px-3 text-xs text-white focus:border-amber-400/50 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    {isZh ? "工作邮箱 *" : "Work Email *"}
                  </label>
                  <input
                    type="email"
                    required
                    value={buyerEmail}
                    onChange={(e) => setBuyerEmail(e.target.value)}
                    placeholder="buyer@domain.com"
                    className="mt-1 h-9 w-full rounded-xl border border-white/10 bg-black/50 px-3 text-xs text-white focus:border-amber-400/50 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    {isZh ? "X / LinkedIn / GitHub 主页 *" : "X / LinkedIn / GitHub URL *"}
                  </label>
                  <input
                    type="text"
                    required
                    value={buyerSocial}
                    onChange={(e) => setBuyerSocial(e.target.value)}
                    placeholder="https://x.com/yourhandle"
                    className="mt-1 h-9 w-full rounded-xl border border-white/10 bg-black/50 px-3 font-mono text-xs text-white focus:border-amber-400/50 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      {isZh ? "收购预算区间 *" : "Budget Range *"}
                    </label>
                    <select
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      className="mt-1 h-9 w-full rounded-xl border border-white/10 bg-black/50 px-2.5 text-xs text-amber-200 focus:outline-none"
                    >
                      <option value="<$5k" className="bg-zinc-950">&lt; $5k</option>
                      <option value="$5k - $15k" className="bg-zinc-950">$5k - $15k</option>
                      <option value="$15k - $50k" className="bg-zinc-950">$15k - $50k</option>
                      <option value="$50k - $150k" className="bg-zinc-950">$50k - $150k</option>
                      <option value="$150k+" className="bg-zinc-950">$150k+</option>
                      {product.askingPrice && (
                        <option value={product.askingPrice} className="bg-zinc-950">
                          {product.askingPrice}
                        </option>
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      {isZh ? "资金背景" : "Buyer Type"}
                    </label>
                    <select
                      value={fundingType}
                      onChange={(e) =>
                        setFundingType(
                          e.target.value as "bootstrapped" | "fund" | "company"
                        )
                      }
                      className="mt-1 h-9 w-full rounded-xl border border-white/10 bg-black/50 px-2.5 text-xs text-zinc-200 focus:outline-none"
                    >
                      <option value="bootstrapped" className="bg-zinc-950">
                        {isZh ? "个人现金收购" : "Cash / Individual"}
                      </option>
                      <option value="fund" className="bg-zinc-950">
                        {isZh ? "Micro-PE / 基金" : "Micro-PE / Fund"}
                      </option>
                      <option value="company" className="bg-zinc-950">
                        {isZh ? "公司战略并购" : "Strategic Company"}
                      </option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    {isZh ? "收购意向与问题（至少 10 字）*" : "Offer Details / Questions *"}
                  </label>
                  <textarea
                    rows={4}
                    required
                    minLength={10}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      isZh
                        ? "简述你的背景、期望交接方式及初步报价范围..."
                        : "Share your background, timeline, and initial offer terms..."
                    }
                    className="mt-1 w-full rounded-xl border border-white/10 bg-black/50 p-3 text-xs text-white placeholder:text-zinc-600 focus:border-amber-400/50 focus:outline-none"
                  />
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-white/10 bg-black/40 p-3 text-[11px] leading-relaxed text-zinc-300">
                  <input
                    type="checkbox"
                    checked={ndaAccepted}
                    onChange={(e) => setNdaAccepted(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-amber-400"
                  />
                  <span>
                    {isZh
                      ? "我同意简易保密协议（NDA）：绝不外泄卖家提供的脱敏后台数据、客户明细与源码架构，仅用于本次收购评估。"
                      : "I agree to the Mutual NDA: I will keep all financial, customer, and technical details strictly confidential for acquisition evaluation only."}
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={sending || !ndaAccepted}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 text-xs font-bold text-zinc-950 shadow-[0_0_24px_rgba(245,158,11,0.28)] transition-colors hover:bg-amber-300 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>
                    {sending
                      ? isZh
                        ? "提交中..."
                        : "Submitting..."
                      : isZh
                        ? "签署 NDA 并发送收购意向"
                        : "Sign NDA & Request Data Room"}
                  </span>
                </button>

                {statusMsg && (
                  <div
                    className={cn(
                      "rounded-xl border px-3.5 py-2.5 text-xs font-medium",
                      statusMsg.type === "ok"
                        ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                        : "border-red-500/35 bg-red-500/10 text-red-300"
                    )}
                  >
                    {statusMsg.text}
                  </div>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
