"use client";

import React, { useState } from "react";
import { CheckCircle2, Loader2, Mail, Sparkles } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { trackFunnelEvent } from "@/lib/track-event";
import { cn } from "@/lib/utils";

export function NewsletterCard({
  source = "homepage",
  compact = false,
}: {
  source?: string;
  compact?: boolean;
}) {
  const { locale } = useI18n();
  const isZh = locale === "zh";
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setStatus(null);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), source, locale }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus({
          type: "err",
          text: data.error || (isZh ? "请输入有效的邮箱地址。" : "Please enter a valid email."),
        });
      } else {
        setEmail("");
        trackFunnelEvent("newsletter_subscribed", { source, locale });
        setStatus({
          type: "ok",
          text: data.alreadySubscribed
            ? isZh
              ? "你已经订阅过啦，每周二准时查收最新赚钱项目拆解！"
              : "You're already subscribed — watch your inbox every Tuesday!"
            : isZh
              ? "订阅成功！每周二免费送你 2 篇真实盈利独立项目拆解与冷启动打法。"
              : "Subscribed! Expect 2 profitable indie project teardowns every Tuesday.",
        });
      }
    } catch {
      setStatus({
        type: "err",
        text: isZh ? "网络异常，请稍后重试。" : "Network error, please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-3xl border border-emerald-500/25 bg-gradient-to-br from-emerald-500/[0.08] via-white to-cyan-500/[0.06] dark:from-[#0C1613] dark:via-[#0B0B0F] dark:to-[#0A1118]",
        compact ? "p-6" : "p-7 sm:p-10"
      )}
    >
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
        <div className="max-w-xl">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {isZh ? "每周免费周刊 · 0 废话干货" : "FREE WEEKLY BRIEFING"}
            </span>
          </div>
          <h3 className="mt-3 text-xl font-extrabold tracking-tight text-zinc-950 sm:text-2xl dark:text-white">
            {isZh
              ? "每周二，把 2 个真实赚钱的独立项目拆解发到你邮箱"
              : "Get 2 profitable indie project teardowns in your inbox every Tuesday"}
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-zinc-600 sm:text-sm dark:text-zinc-400">
            {isZh
              ? "真实 MRR、第一笔收入怎么赚到的、核心 SEO/社媒获客渠道与避坑复盘。随时一键退订，绝不发垃圾邮件。"
              : "Real MRR numbers, how they landed their first 100 paying users, and exact acquisition playbooks. Zero spam, unsubscribe anytime."}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex w-full max-w-md flex-col gap-2 sm:flex-row"
        >
          <div className="relative flex-1">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={isZh ? "输入你的常用邮箱..." : "you@domain.com"}
              aria-label={isZh ? "输入你的常用邮箱" : "Email address"}
              className="h-11 w-full rounded-xl border border-zinc-200 bg-white pl-10 pr-3 text-base text-zinc-950 placeholder:text-zinc-400 focus:border-emerald-500/60 focus:outline-none sm:text-sm dark:border-white/15 dark:bg-black/60 dark:text-white dark:placeholder:text-zinc-500"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-zinc-950 px-5 text-xs font-bold text-white transition-colors hover:bg-zinc-800 disabled:opacity-50 dark:bg-emerald-400 dark:text-zinc-950 dark:hover:bg-emerald-300"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <span>{isZh ? "免费订阅" : "Subscribe Free"}</span>
            )}
          </button>
        </form>
      </div>

      {status && (
        <div
          className={cn(
            "mt-4 flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium",
            status.type === "ok"
              ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-red-500/35 bg-red-500/10 text-red-600 dark:text-red-300"
          )}
        >
          {status.type === "ok" && (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
          )}
          <span>{status.text}</span>
        </div>
      )}
    </div>
  );
}
