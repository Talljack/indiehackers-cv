/**
 * Lightweight 1-to-1 map from Roadmap taskId to /launch/guides/[slug].
 * Kept separate from the full 130KB+ guide markdown content so client pages
 * like /launch don't bundle all 24 full-length tutorials.
 */
export const TASK_TO_GUIDE_SLUG: Record<string, string> = {
  "val-1": "find-profitable-indie-niches",
  "val-2": "distribution-first-channel-lock",
  "val-3": "reddit-appstore-pain-mining",
  "val-4": "48h-waitlist-presale-validation",
  "bld-1": "indie-tech-stack-boilerplate",
  "bld-2": "indie-ui-design-craft",
  "bld-3": "agent-skills-workflow",
  "bld-4": "ai-coding-skills-and-security",
  "mon-1": "global-payments-stripe-creem-iap",
  "mon-2": "indie-pricing-and-compliance",
  "mon-3": "saas-ios-legal-compliance",
  "mon-4": "live-checkout-webhook-testing",
  "ln-1": "cold-start-first-10-users",
  "ln-2": "prelaunch-24h-seo-checklist",
  "ln-3": "high-dr-directory-backlinks",
  "ln-4": "launch-channels-ph-v2ex-xhs",
  "gr-1": "web-seo-longtail-matrix",
  "gr-2": "seo-and-ios-aso-compounding",
  "gr-3": "ai-api-cost-control-architecture",
  "gr-4": "friday-digest-newsletter-retention",
  "sc-1": "production-ops-monitoring-disputes",
  "sc-2": "verified-cv-portfolio-moat",
  "sc-3": "milestone-storytelling-growth",
  "sc-4": "build-in-public-to-exit",
};

export function getGuideSlugForTask(taskId: string): string {
  return TASK_TO_GUIDE_SLUG[taskId] ?? "find-profitable-indie-niches";
}
