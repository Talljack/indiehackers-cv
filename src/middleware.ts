import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PRIMARY_HOSTS = new Set([
  "indiehackers.cv",
  "www.indiehackers.cv",
  "localhost",
  "127.0.0.1",
]);

function isCustomHost(rawHost: string | null): string | null {
  if (!rawHost) return null;
  const host = rawHost.toLowerCase().split(":")[0].trim();
  if (!host || PRIMARY_HOSTS.has(host) || host.endsWith(".vercel.app")) {
    return null;
  }
  return host;
}

export async function middleware(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const pathname = request.nextUrl.pathname;

  // 1. Real Custom Domain routing (e.g. cv.yourdomain.com -> /<username>) for Pro/Lifetime makers
  const customHost = isCustomHost(request.headers.get("host"));
  if (
    customHost &&
    url &&
    key &&
    pathname === "/"
  ) {
    try {
      const restUrl = `${url.replace(/\/$/, "")}/rest/v1/profiles?custom_domain=ilike.${encodeURIComponent(customHost)}&select=username,plan&limit=1`;
      const res = await fetch(restUrl, {
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
        },
        next: { revalidate: 120 },
      });
      if (res.ok) {
        const rows = (await res.json()) as {
          username?: string;
          plan?: string;
        }[];
        const match = rows[0];
        if (
          match?.username &&
          (match.plan === "pro" || match.plan === "lifetime")
        ) {
          const rewriteUrl = request.nextUrl.clone();
          rewriteUrl.pathname = `/${encodeURIComponent(match.username)}`;
          return NextResponse.rewrite(rewriteUrl);
        }
      }
    } catch {
      // Fall through to standard page if DNS/DB lookup temporarily fails
    }
  }

  // Skip session refresh on public homepage on primary domain to keep TTFB minimal
  if (pathname === "/") {
    return NextResponse.next({ request });
  }

  if (!url || !key) {
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(
        cookiesToSet: { name: string; value: string; options: CookieOptions }[]
      ) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  // Refresh expiring session cookies so Server Components & API routes stay in sync
  await supabase.auth.getUser().catch(() => {});

  return response;
}

export const config = {
  matcher: [
    "/",
    "/dashboard/:path*",
    "/login",
    "/api/account/:path*",
    "/api/admin/:path*",
    "/api/ai/:path*",
    "/api/avatar",
    "/api/billing/:path*",
    "/api/bookmarks",
    "/api/checkout",
    "/api/claim/:path*",
    "/api/digest/:path*",
    "/api/import/:path*",
    "/api/inquiries",
    "/api/launch/:path*",
    "/api/stories/curate",
    "/api/username/:path*",
    "/api/verify/:path*",
    "/api/waitlist",
  ],
};
