"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Languages, LogIn, Moon, Search, Sparkles, Sun, User } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { useI18n } from "@/lib/i18n/context";
import { useSiteTheme } from "@/lib/theme/context";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export function Navbar() {
  const pathname = usePathname();
  const { locale, dict, setLocale } = useI18n();
  const { theme, toggleTheme } = useSiteTheme();
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      setUserEmail(data.user?.email ?? null);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user?.email ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  const navItems = [
    {
      href: "/#directory",
      label: locale === "zh" ? "实力榜" : "Makers",
      active: pathname === "/",
    },
    {
      href: "/stories",
      label: locale === "zh" ? "案例库" : "Playbooks",
      active: pathname.startsWith("/stories"),
    },
    {
      href: "/radar",
      label: locale === "zh" ? "每日雷达" : "Radar",
      active: pathname.startsWith("/radar"),
    },
    {
      href: "/for-sale",
      label: locale === "zh" ? "待售尽调" : "For Sale",
      active: pathname.startsWith("/for-sale"),
    },
    {
      href: "/launch",
      label: locale === "zh" ? "发布神器" : "Launch Kit",
      active: pathname.startsWith("/launch"),
    },
    {
      href: "/pricing",
      label: locale === "zh" ? "定价" : "Pricing",
      active: pathname.startsWith("/pricing"),
    },
  ];

  const openCommandPalette = () => {
    window.dispatchEvent(new Event("ihcv:open-cmd"));
  };

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/80 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#050507]/80">
      <div className="mx-auto flex h-15 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="group flex items-center gap-2.5 font-semibold tracking-tight text-zinc-950 dark:text-white"
        >
          <BrandMark
            size={28}
            className="shadow-[0_0_16px_rgba(16,185,129,0.22)] transition-transform group-hover:scale-105"
          />
          <span className="font-mono text-sm font-bold tracking-tight">
            indiehackers
            <span className="text-emerald-600 dark:text-emerald-400">.cv</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-emerald-500/60",
                item.active
                  ? "bg-zinc-900/10 text-zinc-950 dark:bg-white/10 dark:text-white"
                  : "text-zinc-600 hover:bg-zinc-900/5 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openCommandPalette}
            aria-label="Open quick search"
            title="Search (⌘K)"
            className="hidden h-8 items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 font-mono text-[11px] text-zinc-500 transition-colors hover:border-zinc-300 hover:text-zinc-900 sm:inline-flex dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400 dark:hover:border-white/20 dark:hover:text-zinc-200"
          >
            <Search className="h-3 w-3" />
            <span>⌘K</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            title={theme === "dark" ? "切换浅色模式" : "切换暗黑模式"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-100 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:border-white/20 dark:hover:bg-white/[0.08] dark:hover:text-white"
          >
            {theme === "dark" ? (
              <Sun className="h-3.5 w-3.5 text-amber-400" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-zinc-700" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setLocale(locale === "en" ? "zh" : "en")}
            aria-label={locale === "en" ? "Switch to Chinese" : "切换到英文"}
            title={locale === "en" ? "切换中文" : "Switch to English"}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-100 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:border-white/20 dark:hover:bg-white/[0.08] dark:hover:text-white"
          >
            <Languages className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
            <span className="font-mono text-[11px]">
              {locale === "en" ? "中文" : "EN"}
            </span>
          </button>

          {!userEmail && (
            <Link
              href="/login"
              aria-label={locale === "zh" ? "登录" : "Sign in"}
              title={locale === "zh" ? "登录 (Google / GitHub / 邮箱)" : "Sign in"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700 outline-none transition-colors hover:border-zinc-300 hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-emerald-500/60 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:border-white/20 dark:hover:bg-white/[0.08] dark:hover:text-white"
            >
              <LogIn className="h-3.5 w-3.5" />
            </Link>
          )}

          <Link
            href="/dashboard"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-zinc-950 px-3 text-xs font-bold text-white shadow-sm outline-none transition-all hover:bg-zinc-800 focus-visible:ring-2 focus-visible:ring-emerald-500/60 dark:bg-emerald-400 dark:text-zinc-950 dark:shadow-[0_0_20px_rgba(16,185,129,0.3)] dark:hover:bg-emerald-300"
          >
            {userEmail ? (
              <>
                <User className="h-3.5 w-3.5 text-emerald-400 dark:text-zinc-950" />
                <span>{locale === "zh" ? "工作台" : "Studio"}</span>
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5 text-emerald-400 dark:text-zinc-950" />
                <span>{dict.nav.claimCta}</span>
              </>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
