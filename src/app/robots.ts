import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://indiehackers.cv"
  ).replace(/\/$/, "");

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/dashboard",
        "/login",
        "/for-sale",
        "/sponsor",
        "/auth/",
        "/api/verify/",
        "/api/admin/",
        "/api/account/",
        "/api/ai/",
        "/api/analytics/",
        "/api/billing/",
        "/api/profile/",
        "/api/cron/",
        "/api/webhooks/",
        "/api/checkout",
      ],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
