"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, KeyRound, Loader2, Mail } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { useI18n } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.11.79-.25.79-.56v-2.02c-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.68.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
    </svg>
  );
}

export function AuthPanel({
  nextPath = "/dashboard",
  claimHandle,
  initialError,
  compact = false,
  onSuccess,
}: {
  nextPath?: string;
  claimHandle?: string | null;
  initialError?: string | null;
  compact?: boolean;
  onSuccess?: (email: string) => void;
}) {
  const { locale } = useI18n();
  const isZh = locale === "zh";
  const router = useRouter();
  const supabaseReady = isSupabaseConfigured();

  const [oauthLoading, setOauthLoading] = useState<"google" | "github" | null>(
    null
  );
  const [email, setEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [step, setStep] = useState<"email" | "verify">("email");
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    initialError ? { type: "err", text: initialError } : null
  );

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleOAuth = async (provider: "google" | "github") => {
    const supabase = createClient();
    if (!supabase) {
      setMsg({
        type: "err",
        text: isZh
          ? "Supabase 尚未配置。"
          : "Supabase is not configured yet.",
      });
      return;
    }
    setOauthLoading(provider);
    setMsg(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
      },
    });
    if (error) {
      setOauthLoading(null);
      const isDisabled = /not enabled|Unsupported provider/i.test(error.message);
      setMsg({
        type: "err",
        text: isDisabled
          ? isZh
            ? `${provider === "google" ? "Google" : "GitHub"} 登录尚未在 Supabase 后台填入 OAuth Client ID/Secret，请先使用下方「邮箱验证码」登录。`
            : `${provider === "google" ? "Google" : "GitHub"} OAuth is not enabled in Supabase yet. Use Email Verification below for instant sign-in.`
          : error.message,
      });
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    const cleanEmail = email.trim();
    if (!supabase || !cleanEmail) return;
    setSending(true);
    setMsg(null);
    const { error } = await supabase.auth.signInWithOtp({
      email: cleanEmail,
      options: {
        shouldCreateUser: true,
        emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
      },
    });
    setSending(false);
    if (error) {
      setMsg({ type: "err", text: error.message });
    } else {
      setStep("verify");
      setCooldown(60);
      setMsg({
        type: "ok",
        text: isZh
          ? `验证码与登录链接已发送至 ${cleanEmail}，请查收邮件（含垃圾箱）。`
          : `Sent a verification code & magic link to ${cleanEmail}. Check your inbox.`,
      });
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    const cleanToken = otpCode.replace(/\s+/g, "");
    if (!supabase || !cleanToken) return;
    setVerifying(true);
    setMsg(null);
    const { data, error } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: cleanToken,
      type: "email",
    });
    setVerifying(false);
    if (error) {
      setMsg({
        type: "err",
        text: isZh
          ? `验证码无效或已过期：${error.message}`
          : `Invalid or expired code: ${error.message}`,
      });
    } else {
      const signedInEmail = data.user?.email || email.trim();
      setMsg({
        type: "ok",
        text: isZh ? "验证成功，正在进入工作台..." : "Verified! Redirecting...",
      });
      if (onSuccess) {
        onSuccess(signedInEmail);
      } else {
        router.push(nextPath);
        router.refresh();
      }
    }
  };

  if (!supabaseReady) {
    return (
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-700 dark:text-amber-200">
        {isZh
          ? "当前为本地预览模式，配置 Supabase 环境变量后即可启用 Google / GitHub / 邮箱验证码登录。"
          : "Local preview mode active. Configure Supabase env vars to enable Google, GitHub, and Email OTP login."}
      </div>
    );
  }

  return (
    <div
      className={cn(
        compact
          ? ""
          : "rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8 dark:border-white/[0.1] dark:bg-[#0B0B0F]"
      )}
    >
      {!compact && (
        <div className="text-center">
          {claimHandle && (
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
              <span>indiehackers.cv/{claimHandle}</span>
            </div>
          )}
          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-950 dark:text-white">
            {isZh ? "登录 indiehackers.cv" : "Sign in to indiehackers.cv"}
          </h1>
          <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400">
            {claimHandle
              ? isZh
                ? `登录后即可认领专属短链 indiehackers.cv/${claimHandle} 并发布你的公开履历`
                : `Sign in to claim indiehackers.cv/${claimHandle} and publish your public CV`
              : isZh
                ? "支持 Google、GitHub 或邮箱验证码免密登录，30 秒发布你的公开履历"
                : "Sign in with Google, GitHub, or email verification code"}
          </p>
        </div>
      )}

      {/* OAuth Providers: Google & GitHub */}
      <div className={cn("grid gap-2.5 sm:grid-cols-2", !compact && "mt-6")}>
        <button
          type="button"
          onClick={() => handleOAuth("google")}
          disabled={oauthLoading !== null}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 text-xs font-semibold text-zinc-800 shadow-xs transition-colors hover:bg-zinc-50 disabled:opacity-50 dark:border-white/15 dark:bg-white/[0.04] dark:text-zinc-100 dark:hover:bg-white/[0.08]"
        >
          {oauthLoading === "google" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <GoogleIcon className="h-4 w-4" />
          )}
          <span>{isZh ? "使用 Google 登录" : "Continue with Google"}</span>
        </button>

        <button
          type="button"
          onClick={() => handleOAuth("github")}
          disabled={oauthLoading !== null}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 text-xs font-semibold text-zinc-800 shadow-xs transition-colors hover:bg-zinc-50 disabled:opacity-50 dark:border-white/15 dark:bg-white/[0.06] dark:text-white dark:hover:bg-white/[0.12]"
        >
          {oauthLoading === "github" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <GitHubIcon className="h-4 w-4" />
          )}
          <span>{isZh ? "使用 GitHub 登录" : "Continue with GitHub"}</span>
        </button>
      </div>

      {/* Divider */}
      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-zinc-200 dark:bg-white/10" />
        <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          {isZh ? "或使用邮箱验证码登录" : "or continue with email"}
        </span>
        <div className="h-px flex-1 bg-zinc-200 dark:bg-white/10" />
      </div>

      {/* Email OTP / Magic Link Form */}
      {step === "email" ? (
        <form onSubmit={handleSendOtp} className="space-y-3">
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={isZh ? "输入你的邮箱地址..." : "you@domain.com"}
              className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 pl-9 pr-3 text-base text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white focus:outline-none sm:text-sm dark:border-white/10 dark:bg-black/50 dark:text-zinc-100 dark:placeholder:text-zinc-500"
            />
          </div>
          <button
            type="submit"
            disabled={sending || !email.trim()}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-zinc-950 px-4 text-xs font-bold text-white shadow-xs transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500 disabled:shadow-none dark:bg-emerald-500 dark:text-zinc-950 dark:shadow-[0_0_20px_rgba(16,185,129,0.25)] dark:hover:bg-emerald-400 dark:disabled:bg-white/10 dark:disabled:text-zinc-500"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowRight className="h-4 w-4" />
            )}
            <span>
              {isZh ? "发送邮箱验证码" : "Send Email Verification Code"}
            </span>
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp} className="space-y-3">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span className="truncate font-mono">{email}</span>
            <button
              type="button"
              onClick={() => {
                setStep("email");
                setOtpCode("");
                setMsg(null);
              }}
              className="shrink-0 font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
            >
              {isZh ? "更换邮箱" : "Change email"}
            </button>
          </div>

          <div className="relative">
            <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              maxLength={8}
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              placeholder={isZh ? "输入邮件中的验证码" : "Enter verification code"}
              className="h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 pl-9 pr-3 font-mono text-base font-bold tracking-[0.25em] text-zinc-900 placeholder:tracking-normal placeholder:font-normal placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-white/10 dark:bg-black/50 dark:text-emerald-300 dark:placeholder:text-zinc-500"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={verifying || otpCode.trim().length < 6}
              className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-zinc-950 px-4 text-xs font-bold text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400 dark:disabled:bg-white/10 dark:disabled:text-zinc-500"
            >
              {verifying ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              <span>{isZh ? "验证并登录" : "Verify & Sign In"}</span>
            </button>

            <button
              type="button"
              disabled={cooldown > 0 || sending}
              onClick={handleSendOtp}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-zinc-200 px-3 font-mono text-[11px] font-semibold text-zinc-600 hover:bg-zinc-50 disabled:opacity-50 dark:border-white/15 dark:text-zinc-300 dark:hover:bg-white/5"
            >
              {cooldown > 0
                ? `${cooldown}s`
                : isZh
                  ? "重发"
                  : "Resend"}
            </button>
          </div>
        </form>
      )}

      {msg && (
        <div
          className={cn(
            "mt-4 rounded-xl border px-3.5 py-2.5 text-xs font-medium",
            msg.type === "ok"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300"
          )}
        >
          {msg.text}
        </div>
      )}
    </div>
  );
}
