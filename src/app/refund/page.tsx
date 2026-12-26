import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Refund Policy",
  description: "7-day no-questions-asked refund policy for indiehackers.cv.",
  alternates: { canonical: "/refund" },
};

export default function RefundPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-zinc-950 dark:text-white">
        7-Day Refund Policy · 7 天无理由退款政策
      </h1>
      <p className="mt-2 font-mono text-xs text-zinc-500">
        Simple, fair, founder-friendly guarantee · indiehackers.cv
      </p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-emerald-900 dark:text-emerald-200">
          <strong>7 天无理由全额退款承诺（7-Day Money-Back Guarantee）：</strong>{" "}
          如果你在购买 Pro 会员或早鸟终身版后的 7 天内觉得对你的独立开发没有足够帮助，发送收据邮件即可 100% 原路退回，无需繁琐理由。
        </div>

        <section>
          <h2 className="text-base font-bold text-zinc-950 dark:text-white">
            1. Pro &amp; Lifetime Memberships · Pro 订阅与终身买断
          </h2>
          <p className="mt-2">
            首次购买后 7 个自然日内可申请 100% 全额退款。按月/按年订阅也可随时在工作台的账单门户（Stripe Billing Portal）一键取消自动续费，绝无隐藏扣款。
          </p>
          <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            Eligible for a full 100% refund within 7 calendar days of initial
            purchase. Subscriptions can also be canceled anytime in one click
            from your Dashboard Billing Portal.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-zinc-950 dark:text-white">
            2. How to Request a Refund · 如何申请退款
          </h2>
          <p className="mt-2">
            将你的付款邮箱或收据发至{" "}
            <a
              href="mailto:support@indiehackers.cv"
              className="font-mono text-emerald-600 underline dark:text-emerald-400"
            >
              support@indiehackers.cv
            </a>{" "}
            ，我们会在 24–48 小时内将款项原路退回至你的支付账户。
          </p>
          <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            Email your receipt to support@indiehackers.cv and refunds are
            processed within 24–48 hours back to your original payment method.
          </p>
        </section>
      </div>

      <div className="mt-10 border-t border-zinc-200 pt-6 text-xs text-zinc-500 dark:border-white/10">
        <Link href="/pricing" className="mr-4 text-emerald-600 hover:underline dark:text-emerald-400">
          ← Back to Pricing
        </Link>
        <Link href="/privacy" className="mr-4 hover:underline">
          Privacy Policy
        </Link>
        <Link href="/terms" className="hover:underline">
          Terms of Service
        </Link>
      </div>
    </div>
  );
}
