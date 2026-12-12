"use client";

import React, { useEffect, useState } from "react";
import { Bell, CheckCircle2, Loader2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";

const BUDGET_TIERS = [
  "$1k - $10k",
  "$10k - $50k",
  "$50k - $200k",
  "$200k+",
] as const;

const TRACKS = [
  { id: "SaaS", zh: "Web SaaS", en: "Web SaaS" },
  { id: "iOS", zh: "iOS / 移动端", en: "iOS / Mobile" },
  { id: "AI", zh: "AI 工具", en: "AI Tools" },
  { id: "Extension", zh: "浏览器插件 / 开发者工具", en: "Extensions / DevTools" },
] as const;

export function DealAlertCard() {
  const { locale } = useI18n();
  const isZh = locale === "zh";

  const [email, setEmail] = useState("");
  const [budget, setBudget] = useState<string>("$10k - $50k");
  const [categories, setCategories] = useState<string[]>(["SaaS", "AI"]);
  const [subscriberCount, setSubscriberCount] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/deal-alerts")
      .then((r) => r.json())
      .then((d) => {
        if (typeof d.subscriberCount === "number") {
          setSubscriberCount(d.subscriberCount);
        }
      })
      .catch(() => {});
  }, []);

  const toggleCat = (id: string) => {
    setCategories((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((c) => c !== id)
          : prev
        : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/deal-alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, budget, categories }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || (isZh ? "订阅失败，请重试" : "Failed to subscribe"));
        return;
      }
      setDone(true);
      if (typeof data.subscriberCount === "number") {
        setSubscriberCount(data.subscriberCount);
      }
      setEmail("");
    } catch {
      setError(isZh ? "网络异常，请重试" : "Network error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mt-8 rounded-3xl border border-amber-500/30 bg-gradient-to-br from-amber-500/[0.08] via-white to-white p-6 dark:from-amber-500/[0.08] dark:via-[#0B0B0F] dark:to-[#0B0B0F]">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="max-w-xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">
              <Bell className="h-3 w-3" />
              <span>{isZh ? "买家 Deal Alert 订阅池" : "Buyer Deal Alerts"}</span>
            </span>
            {subscriberCount > 0 && (
              <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                {isZh
                  ? `已有 ${subscriberCount} 位认证买家订阅待售通知`
                  : `${subscriberCount} buyers subscribed for new listings`}
              </span>
            )}
          </div>
          <h2 className="mt-2 text-lg font-bold text-zinc-950 dark:text-white">
            {isZh
              ? "新挂牌 Micro-SaaS 第一时间推送到你邮箱"
              : "Get notified first when verified Micro-SaaS projects list for sale"}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
            {isZh
              ? "选择预算区间与偏好赛道，有符合条件且经过收入验真的项目挂牌时直发尽调室链接（0% 佣金直连卖家）。"
              : "Pick your budget & focus areas. Receive instant NDA Data Room links when matching verified projects go live."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="w-full max-w-lg space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            {BUDGET_TIERS.map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setBudget(tier)}
                className={cn(
                  "rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors",
                  budget === tier
                    ? "border-amber-500 bg-amber-400 text-zinc-950"
                    : "border-zinc-200 bg-white text-zinc-600 hover:border-amber-500/40 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300"
                )}
              >
                {tier}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {TRACKS.map((tr) => {
              const active = categories.includes(tr.id);
              return (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => toggleCat(tr.id)}
                  className={cn(
                    "rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors",
                    active
                      ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "border-zinc-200 bg-white text-zinc-500 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-400"
                  )}
                >
                  {isZh ? tr.zh : tr.en}
                </button>
              );
            })}
          </div>

          <div className="flex gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={isZh ? "输入买家邮箱..." : "buyer@fund.com"}
              className="h-10 min-w-0 flex-1 rounded-xl border border-zinc-200 bg-white px-3 text-xs text-zinc-950 placeholder:text-zinc-400 focus:border-amber-500/60 focus:outline-none dark:border-white/10 dark:bg-black/40 dark:text-white"
            />
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-amber-400 px-4 text-xs font-bold text-zinc-950 hover:bg-amber-300 disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Bell className="h-3.5 w-3.5" />
              )}
              <span>{isZh ? "订阅提醒" : "Alert Me"}</span>
            </button>
          </div>

          {done && (
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>
                {isZh
                  ? "已加入买家 Deal Alert 队列，有匹配项目上线会第一时间通知你！"
                  : "Subscribed! You'll get notified as soon as matching projects list."}
              </span>
            </p>
          )}
          {error && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}
        </form>
      </div>
    </section>
  );
}
