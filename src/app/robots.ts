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
        "/auth/",
        "/api/verify/",
        "/api/admin/",
        "/api/account/",
        "/api/ai/",
        "/api/checkout",
      ],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
