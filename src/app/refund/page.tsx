import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Refund Policy",
  description: "7-day no-questions-asked refund policy for indiehackers.cv.",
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
          <strong>7-Day Money-Back Guarantee：</strong> If Pro or Lifetime isn&apos;t
          worth 10x what you paid, email us within 7 days of purchase for a 100%
          refund — no hoops, no awkward questions.
        </div>

        <section>
          <h2 className="text-base font-bold text-zinc-950 dark:text-white">
            1. Pro &amp; Lifetime Memberships
          </h2>
          <p className="mt-2">
            Eligible for a full 100% refund within 7 calendar days of initial
            purchase. Subscriptions can also be canceled anytime in one click
            from your Dashboard Billing Portal so you are never charged again.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-zinc-950 dark:text-white">
            2. Sponsor Slots &amp; Done-For-You Submissions
          </h2>
          <p className="mt-2">
            Full refund available anytime before your sponsor slot goes live or
            before manual directory submission work begins.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-zinc-950 dark:text-white">
            3. How to Request a Refund
          </h2>
          <p className="mt-2">
            Send your Stripe receipt email to{" "}
            <a
              href="mailto:support@indiehackers.cv"
              className="font-mono text-emerald-600 underline dark:text-emerald-400"
            >
              support@indiehackers.cv
            </a>{" "}
            and refunds are processed within 24–48 hours back to your original
            payment method.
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
