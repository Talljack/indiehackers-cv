"use client";

import React from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Download,
  Loader2,
  Lock,
  Trash2,
  UserCog,
} from "lucide-react";
import type { MakerProfile } from "@/types/profile";
import { cn } from "@/lib/utils";

interface DashboardSettingsTabProps {
  isZh: boolean;
  isPro: boolean;
  isPublished: boolean;
  profile: MakerProfile;
  userEmail: string | null;
  privateMode: boolean;
  prefsSaving: boolean;
  deleteConfirm: string;
  deletingAccount: boolean;
  accountMsg: string | null;
  onTogglePrivateMode: (next: boolean) => void;
  onOpenOwnershipVerify: () => void;
  onOpenAuthModal: () => void;
  onDeleteConfirmChange: (val: string) => void;
  onDeleteAccount: () => void;
}

export function DashboardSettingsTab({
  isZh,
  isPro,
  isPublished,
  profile,
  userEmail,
  privateMode,
  prefsSaving,
  deleteConfirm,
  deletingAccount,
  accountMsg,
  onTogglePrivateMode,
  onOpenOwnershipVerify,
  onOpenAuthModal,
  onDeleteConfirmChange,
  onDeleteAccount,
}: DashboardSettingsTabProps) {
  return (
    <div className="mt-6 space-y-4">
      <div className="rounded-3xl border border-amber-500/25 bg-[#0B0B0F] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Lock className="h-4 w-4 text-amber-400" />
              <span>
                {isZh
                  ? "私密模式（仅自己可见）"
                  : "Private Mode (Only Visible to You)"}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
              {isZh
                ? "开启后，你的主页会立即从首页公开广场隐藏，其他人访问你的短链也看不到资料；你仍可正常使用工作台、AI 诊断和数据分析。"
                : "When enabled, your page is hidden from the public directory and blocked for non-owners while you use the studio privately."}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={privateMode}
            disabled={prefsSaving}
            onClick={() => onTogglePrivateMode(!privateMode)}
            className={cn(
              "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors",
              privateMode
                ? "border-amber-400 bg-amber-400"
                : "border-white/15 bg-white/10"
            )}
          >
            <span
              className={cn(
                "inline-block h-5 w-5 rounded-full bg-zinc-950 shadow transition-transform",
                privateMode ? "translate-x-6" : "translate-x-1"
              )}
            />
          </button>
        </div>
      </div>

      <div className="rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <BadgeCheck className="h-4 w-4 text-emerald-400" />
              <span>
                {isZh
                  ? "主页所有权验证 / 认领名人堂主页"
                  : "Ownership Verification & Claim"}
              </span>
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              {isZh
                ? "仅在需要「本人已认证」徽章或接管平台预收录页面时使用。"
                : "Only needed for a Verified Owner badge or claiming a pre-listed curated page."}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenOwnershipVerify}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
          >
            <span>{isZh ? "去验证所有权 →" : "Open Verification →"}</span>
          </button>
        </div>
      </div>

      <div className="rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-6">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <UserCog className="h-4 w-4 text-emerald-400" />
          <span>{isZh ? "账号" : "Account"}</span>
        </div>
        <div className="mt-3 grid gap-2 text-xs text-zinc-400 sm:grid-cols-2">
          <div>
            {isZh ? "登录邮箱：" : "Signed in as: "}
            <span className="font-mono text-zinc-200">{userEmail || "—"}</span>
          </div>
          <div>
            {isZh ? "当前方案：" : "Plan: "}
            <span className="font-mono text-zinc-200">
              {(profile.plan || "free").toUpperCase()}
            </span>
            {!isPro && (
              <Link
                href="/pricing"
                className="ml-2 text-emerald-400 hover:underline"
              >
                {isZh ? "升级" : "Upgrade"}
              </Link>
            )}
          </div>
        </div>
        {!userEmail && (
          <button
            type="button"
            onClick={onOpenAuthModal}
            className="mt-4 inline-flex h-9 items-center rounded-xl bg-emerald-400 px-4 text-xs font-bold text-zinc-950 hover:bg-emerald-300"
          >
            {isZh ? "登录后管理账号" : "Sign in to manage account"}
          </button>
        )}
      </div>

      {userEmail && (
        <>
          <div className="rounded-3xl border border-white/[0.08] bg-[#0B0B0F] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-bold text-white">
                  {isZh ? "导出我的数据" : "Export my data"}
                </div>
                <p className="mt-1 text-[11px] text-zinc-400">
                  {isZh
                    ? "下载一份 JSON，包含个人资料、全部产品、偏好设置、访客记录与订单。"
                    : "Download a JSON file with your profile, products, preferences, analytics and orders."}
                </p>
              </div>
              <a
                href="/api/account/export"
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 text-xs font-semibold text-zinc-200 hover:bg-white/10"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{isZh ? "下载 JSON" : "Download JSON"}</span>
              </a>
            </div>
          </div>

          <div className="rounded-3xl border border-red-500/25 bg-red-500/[0.04] p-6">
            <div className="text-sm font-bold text-red-300">
              {isZh ? "注销账号" : "Delete account"}
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
              {isZh
                ? `永久删除你的公开 CV（indiehackers.cv/${profile.username}）、全部产品、访客记录、头像和登录账号，无法恢复。已付款订单记录会按财务合规要求匿名保留。`
                : `Permanently deletes your public CV (indiehackers.cv/${profile.username}), products, analytics, avatar and login. This cannot be undone. Paid order records are kept anonymized for accounting.`}
            </p>
            <label className="mt-3 block text-[11px] text-zinc-400">
              {isZh ? "输入 " : "Type "}
              <span className="font-mono font-bold text-zinc-200">
                {isPublished ? profile.username : userEmail}
              </span>
              {isZh ? " 以确认" : " to confirm"}
            </label>
            <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={deleteConfirm}
                onChange={(e) => onDeleteConfirmChange(e.target.value)}
                className="h-9 flex-1 rounded-xl border border-red-500/25 bg-black/50 px-3 font-mono text-base text-zinc-100 focus:border-red-400/60 focus:outline-none sm:text-xs"
              />
              <button
                type="button"
                onClick={onDeleteAccount}
                disabled={
                  deletingAccount ||
                  deleteConfirm.trim().toLowerCase() !==
                    (isPublished ? profile.username : userEmail || "").toLowerCase()
                }
                className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-red-500 px-4 text-xs font-bold text-white hover:bg-red-400 disabled:opacity-40"
              >
                {deletingAccount ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                <span>{isZh ? "永久注销" : "Delete forever"}</span>
              </button>
            </div>
            {accountMsg && (
              <p className="mt-2 text-xs font-medium text-red-300">
                {accountMsg}
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
