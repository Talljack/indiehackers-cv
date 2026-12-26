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
  const langParam = request.nextUrl.searchParams.get("lang");
  const validLang =
    langParam === "zh" || langParam === "en" ? langParam : null;

  const buildRequestHeaders = () => {
    const requestHeaders = new Headers(request.headers);
    if (validLang) {
      requestHeaders.set("x-ihcv-locale", validLang);
    }
    return requestHeaders;
  };

  const attachLangCookie = (res: NextResponse) => {
    if (validLang) {
      res.cookies.set("ihcv_locale", validLang, {
        path: "/",
        maxAge: 31536000,
        sameSite: "lax",
      });
    }
    return res;
  };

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
          return attachLangCookie(
            NextResponse.rewrite(rewriteUrl, {
              request: { headers: buildRequestHeaders() },
            })
          );
        }
      }
    } catch {
      // Fall through to standard page if DNS/DB lookup temporarily fails
    }
  }

  const hasSupabaseAuthCookie = request.cookies
    .getAll()
    .some((c) => c.name.startsWith("sb-"));

  // Fast path: anonymous visitors / crawlers skip Supabase network round-trip for minimal TTFB
  if (!url || !key || !hasSupabaseAuthCookie) {
    return attachLangCookie(
      NextResponse.next({
        request: { headers: buildRequestHeaders() },
      })
    );
  }

  let response = NextResponse.next({
    request: { headers: buildRequestHeaders() },
  });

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
        response = NextResponse.next({
          request: { headers: buildRequestHeaders() },
        });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  // Refresh expiring session cookies so Server Components & API routes stay in sync
  await supabase.auth.getUser().catch(() => {});

  return attachLangCookie(response);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|manifest.webmanifest|opengraph-image|api/og|api/badge|api/widget|api/cv|api/health|api/webhooks|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
