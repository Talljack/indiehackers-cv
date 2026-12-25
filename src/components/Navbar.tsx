"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Languages,
  LayoutDashboard,
  LogIn,
  Menu,
  Moon,
  Search,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import dynamic from "next/dynamic";
import { BrandMark } from "@/components/BrandMark";
import { useI18n } from "@/lib/i18n/context";
import { useSiteTheme } from "@/lib/theme/context";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const AuthPanel = dynamic(
  () => import("@/components/AuthPanel").then((m) => m.AuthPanel),
  {
    ssr: false,
    loading: () => (
      <div className="space-y-3 py-2">
        <div className="grid gap-2.5 sm:grid-cols-2">
          <div className="h-10 animate-pulse rounded-xl bg-zinc-100 dark:bg-white/[0.06]" />
          <div className="h-10 animate-pulse rounded-xl bg-zinc-100 dark:bg-white/[0.06]" />
        </div>
        <div className="h-10 animate-pulse rounded-xl bg-zinc-100 dark:bg-white/[0.06]" />
        <div className="h-10 animate-pulse rounded-xl bg-zinc-100 dark:bg-white/[0.06]" />
      </div>
    ),
  }
);
const SubmitClient = dynamic(
  () => import("@/components/SubmitClient").then((m) => m.SubmitClient),
  {
    ssr: false,
    loading: () => (
      <div className="space-y-3.5 py-2">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="h-10 animate-pulse rounded-xl bg-zinc-100 dark:bg-white/[0.06]" />
          <div className="h-10 animate-pulse rounded-xl bg-zinc-100 dark:bg-white/[0.06]" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="h-10 animate-pulse rounded-xl bg-zinc-100 dark:bg-white/[0.06]" />
          <div className="h-10 animate-pulse rounded-xl bg-zinc-100 dark:bg-white/[0.06]" />
        </div>
        <div className="h-24 animate-pulse rounded-xl bg-zinc-100 dark:bg-white/[0.06]" />
      </div>
    ),
  }
);

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { locale, dict, setLocale } = useI18n();
  const { theme, toggleTheme } = useSiteTheme();
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);

  useEffect(() => {
    const onOpenAuth = () => setAuthModalOpen(true);
    const onOpenSubmit = () => setSubmitModalOpen(true);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAuthModalOpen(false);
        setSubmitModalOpen(false);
      }
    };
    window.addEventListener("ihcv:open-auth", onOpenAuth);
    window.addEventListener("ihcv:open-submit", onOpenSubmit);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("ihcv:open-auth", onOpenAuth);
      window.removeEventListener("ihcv:open-submit", onOpenSubmit);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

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
      label: locale === "zh" ? "项目库" : "Projects",
      active: pathname === "/",
    },
    {
      href: "/stories",
      label: locale === "zh" ? "增长故事" : "Stories",
      active: pathname.startsWith("/stories"),
    },
    {
      href: "/launch",
      label: locale === "zh" ? "工具箱" : "Toolkit",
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
    <>
    <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/80 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#050507]/80">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:h-15 sm:px-6">
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-2 font-semibold tracking-tight text-zinc-950 sm:gap-2.5 dark:text-white"
        >
          <BrandMark
            size={26}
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
                "whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-emerald-500/60",
                item.active
                  ? "bg-zinc-900/10 text-zinc-950 dark:bg-white/10 dark:text-white"
                  : "text-zinc-600 hover:bg-zinc-900/5 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={openCommandPalette}
            aria-label={locale === "zh" ? "打开全站搜索与 Agent" : "Open search & Indie Agent"}
            title="Search & Agent (⌘K)"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 font-mono text-[11px] text-zinc-600 transition-colors hover:border-zinc-300 hover:text-zinc-900 sm:w-auto sm:gap-2 sm:px-2.5 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400 dark:hover:border-white/20 dark:hover:text-zinc-200"
          >
            <Search className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
            <span className="hidden sm:inline">⌘K</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            title={theme === "dark" ? "切换浅色模式" : "切换暗黑模式"}
            className="hidden h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-100 sm:inline-flex dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:border-white/20 dark:hover:bg-white/[0.08] dark:hover:text-white"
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
            className="hidden h-8 items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-100 sm:inline-flex dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:border-white/20 dark:hover:bg-white/[0.08] dark:hover:text-white"
          >
            <Languages className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
            <span className="font-mono text-[11px]">
              {locale === "en" ? "中文" : "EN"}
            </span>
          </button>

          {!userEmail && (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              aria-label={locale === "zh" ? "登录" : "Sign in"}
              title={locale === "zh" ? "登录 (Google / GitHub / 邮箱)" : "Sign in"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700 outline-none transition-colors hover:border-zinc-300 hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-emerald-500/60 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:border-white/20 dark:hover:bg-white/[0.08] dark:hover:text-white"
            >
              <LogIn className="h-3.5 w-3.5" />
            </button>
          )}

          <Link
            href="/dashboard"
            aria-label={
              userEmail
                ? locale === "zh"
                  ? "打开工作台"
                  : "Open Dashboard"
                : dict.nav.claimCta
            }
            className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-zinc-950 px-2 text-[11px] font-bold text-white shadow-sm outline-none transition-all hover:bg-zinc-800 focus-visible:ring-2 focus-visible:ring-emerald-500/60 sm:gap-1.5 sm:px-3 sm:text-xs dark:bg-emerald-400 dark:text-zinc-950 dark:shadow-[0_0_20px_rgba(16,185,129,0.3)] dark:hover:bg-emerald-300"
          >
            {userEmail ? (
              <>
                <LayoutDashboard className="h-3.5 w-3.5 text-emerald-400 dark:text-zinc-950" />
                <span>{locale === "zh" ? "工作台" : "Dashboard"}</span>
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5 text-emerald-400 dark:text-zinc-950" />
                <span className="hidden sm:inline">{dict.nav.claimCta}</span>
                <span className="sm:hidden">{locale === "zh" ? "领短链" : "Claim"}</span>
              </>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700 md:hidden dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-zinc-200/80 bg-white px-4 py-3.5 shadow-lg md:hidden dark:border-white/[0.08] dark:bg-[#08080C]">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  "rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
                  item.active
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-white/[0.06]"
                )}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/submit"
              onClick={() => setMobileMenuOpen(false)}
              className={cn(
                "rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
                pathname.startsWith("/submit")
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-white/[0.06]"
              )}
            >
              {locale === "zh" ? "投稿上榜" : "Submit Story"}
            </Link>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-zinc-200/80 pt-3 dark:border-white/[0.08]">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-xs font-medium text-zinc-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300"
            >
              {theme === "dark" ? (
                <Sun className="h-3.5 w-3.5 text-amber-400" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-zinc-700" />
              )}
              <span>
                {theme === "dark"
                  ? locale === "zh"
                    ? "切换浅色"
                    : "Light Mode"
                  : locale === "zh"
                    ? "切换深色"
                    : "Dark Mode"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setLocale(locale === "en" ? "zh" : "en")}
              className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-xs font-medium text-zinc-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300"
            >
              <Languages className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
              <span>{locale === "en" ? "切换中文" : "English"}</span>
            </button>
          </div>
        </div>
      )}
    </header>

      {/* Global Centered Sign-In Modal (Portaled to body so iOS Safari header backdrop-filter never traps fixed positioning) */}
      {authModalOpen && !userEmail && typeof document !== "undefined" &&
        createPortal(
        <div
          className="fixed inset-0 z-[100] flex min-h-dvh items-center justify-center bg-black/65 p-4 backdrop-blur-sm dark:bg-black/80"
          role="dialog"
          aria-modal="true"
          aria-label={locale === "zh" ? "登录 indiehackers.cv" : "Sign in to indiehackers.cv"}
          onClick={() => setAuthModalOpen(false)}
        >
          <div
            className="relative max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-zinc-200 bg-white p-6 text-zinc-900 shadow-2xl dark:border-white/15 dark:bg-[#0B0B0F] dark:text-zinc-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-zinc-950 dark:text-white">
                  {locale === "zh" ? "登录 indiehackers.cv" : "Sign in to indiehackers.cv"}
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  {locale === "zh"
                    ? "登录后即可认领短链、管理产品并同步云端简历。"
                    : "Sign in to claim your handle, manage products, and publish your CV."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                aria-label={locale === "zh" ? "关闭登录弹窗" : "Close sign-in dialog"}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-zinc-200 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 dark:border-white/10 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <AuthPanel
              compact
              nextPath={
                pathname === "/login"
                  ? "/dashboard"
                  : `${pathname}${typeof window !== "undefined" ? window.location.search : ""}`
              }
              onSuccess={(email) => {
                setUserEmail(email);
                setAuthModalOpen(false);
                window.dispatchEvent(
                  new CustomEvent("ihcv:auth-success", { detail: { email } })
                );
                if (pathname === "/login") {
                  router.push("/dashboard");
                } else {
                  router.refresh();
                }
              }}
            />
          </div>
        </div>,
        document.body
      )}
      {/* Global Centered Submit Project Modal */}
      {submitModalOpen && typeof document !== "undefined" &&
        createPortal(
        <div
          className="fixed inset-0 z-[100] flex min-h-dvh items-center justify-center bg-black/65 p-4 backdrop-blur-sm dark:bg-black/80"
          role="dialog"
          aria-modal="true"
          aria-label={locale === "zh" ? "提交项目 / 推荐开发者" : "Submit Project or Maker"}
          onClick={() => setSubmitModalOpen(false)}
        >
          <div
            className="relative max-h-[88dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-zinc-200 bg-white p-6 text-zinc-900 shadow-2xl dark:border-white/15 dark:bg-[#0B0B0F] dark:text-zinc-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-zinc-950 dark:text-white">
                  {locale === "zh" ? "提交项目 / 推荐独立开发者" : "Submit a Project or Maker"}
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  {locale === "zh"
                    ? "审核通过后将收录至项目库并整理为中英双语增长拆解。"
                    : "Approved submissions are featured in the directory & bilingual playbooks."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSubmitModalOpen(false)}
                aria-label={locale === "zh" ? "关闭提交弹窗" : "Close submit dialog"}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-zinc-200 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 dark:border-white/10 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <SubmitClient compact onClose={() => setSubmitModalOpen(false)} />
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
