import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How indiehackers.cv collects, protects, and handles user data.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-zinc-950 dark:text-white">
        Privacy Policy · 隐私政策
      </h1>
      <p className="mt-2 font-mono text-xs text-zinc-500">
        Last updated: December 2026 · indiehackers.cv
      </p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
        <section>
          <h2 className="text-base font-bold text-zinc-950 dark:text-white">
            1. Data We Collect · 我们收集哪些信息
          </h2>
          <p className="mt-2">
            When you create a Maker CV, subscribe to our newsletter, or submit a
            project on indiehackers.cv, we store only the information you
            explicitly provide (email address, public handle, product metadata,
            and optional social links) in Supabase.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-zinc-950 dark:text-white">
            2. Read-Only Revenue Verification · 只读收入核验安全承诺
          </h2>
          <p className="mt-2">
            When verifying MRR via Stripe, Lemon Squeezy, Creem, Polar, Paddle,
            or RevenueCat, your read-only API key is used solely on the server to
            calculate aggregated active MRR. We never store raw payment API keys
            in the database, never access customer credit cards, and never
            modify billing records.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-zinc-950 dark:text-white">
            3. Payments &amp; Billing · 支付与账单处理
          </h2>
          <p className="mt-2">
            All paid subscriptions and one-time purchases are processed securely
            by Stripe. indiehackers.cv never sees or stores your full card
            number. You can manage or cancel your subscription anytime via the
            Stripe Customer Portal in your Studio dashboard.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-zinc-950 dark:text-white">
            4. Data Deletion &amp; Contact · 数据删除与联系我们
          </h2>
          <p className="mt-2">
            You may request export or permanent deletion of your account and
            profile data at any time by emailing{" "}
            <a
              href="mailto:support@indiehackers.cv"
              className="font-mono text-emerald-600 underline dark:text-emerald-400"
            >
              support@indiehackers.cv
            </a>
            .
          </p>
        </section>
      </div>

      <div className="mt-10 border-t border-zinc-200 pt-6 text-xs text-zinc-500 dark:border-white/10">
        <Link href="/terms" className="mr-4 hover:underline">
          Terms of Service
        </Link>
        <Link href="/refund" className="hover:underline">
          Refund Policy
        </Link>
      </div>
    </div>
  );
}
