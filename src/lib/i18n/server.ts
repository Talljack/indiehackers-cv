import { cookies, headers } from "next/headers";
import type { Locale } from "@/types/profile";

export const LOCALE_COOKIE = "ihcv_locale";

export async function getServerLocale(): Promise<Locale> {
  const headerStore = await headers();
  const urlOverride = headerStore.get("x-ihcv-locale");
  if (urlOverride === "en" || urlOverride === "zh") {
    return urlOverride;
  }
  const cookieStore = await cookies();
  const saved = cookieStore.get(LOCALE_COOKIE)?.value;
  if (saved === "en" || saved === "zh") {
    return saved;
  }
  const acceptLang = headerStore.get("accept-language") || "";
  if (acceptLang.toLowerCase().includes("zh")) {
    return "zh";
  }
  return "en";
}
