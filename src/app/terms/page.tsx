import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms of Service for using indiehackers.cv.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-zinc-950 dark:text-white">
        Terms of Service · 服务条款
      </h1>
      <p className="mt-2 font-mono text-xs text-zinc-500">
        Last updated: December 2026 · indiehackers.cv
      </p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
        <section>
          <h2 className="text-base font-bold text-zinc-950 dark:text-white">
            1. Service Overview · 服务说明
          </h2>
          <p className="mt-2">
            indiehackers.cv is an independent community database of profitable
            indie projects, founder playbooks, and verified Proof-of-Work maker
            portfolios. We are not affiliated with IndieHackers.com.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-zinc-950 dark:text-white">
            2. User Content &amp; Honesty · 内容真实性
          </h2>
          <p className="mt-2">
            You retain full ownership of the profiles, product descriptions, and
            stories you publish. You agree not to impersonate other founders,
            fabricate revenue proofs, or submit malicious/spam links. We reserve
            the right to remove fraudulent listings.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-zinc-950 dark:text-white">
            3. Subscriptions &amp; Refunds · 订阅与退款
          </h2>
          <p className="mt-2">
            Pro subscriptions renew automatically until canceled via Stripe
            Billing Portal. Lifetime passes grant permanent access to Pro
            features for the lifetime of the service. See our{" "}
            <Link
              href="/refund"
              className="text-emerald-600 underline dark:text-emerald-400"
            >
              7-Day Refund Policy
            </Link>{" "}
            for full details.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-zinc-950 dark:text-white">
            4. Contact · 联系方式
          </h2>
          <p className="mt-2">
            Questions about these terms? Reach us at{" "}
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
    </div>
  );
}
