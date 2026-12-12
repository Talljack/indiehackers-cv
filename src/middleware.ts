import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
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
    "/dashboard/:path*",
    "/login",
    "/api/account/:path*",
    "/api/admin/:path*",
    "/api/ai/:path*",
    "/api/avatar",
    "/api/billing/:path*",
    "/api/checkout",
    "/api/claim/:path*",
    "/api/digest/:path*",
    "/api/import/:path*",
    "/api/inquiries",
    "/api/launch/:path*",
    "/api/stories/curate",
    "/api/username/:path*",
    "/api/verify/:path*",
  ],
};
