"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Search,
  Send,
  Sparkles,
  Terminal,
  User,
  X,
} from "lucide-react";
import { CURATED_MAKERS } from "@/data/curated-makers";
import { useI18n } from "@/lib/i18n/context";
import { formatMrr, slugifyUsername } from "@/lib/utils";

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();
  const { locale, tText } = useI18n();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    const onCustomOpen = () => setOpen(true);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("ihcv:open-cmd", onCustomOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("ihcv:open-cmd", onCustomOpen);
    };
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CURATED_MAKERS.slice(0, 5);
    return CURATED_MAKERS.filter((m) =>
      [m.name, m.username, ...m.products.map((p) => p.name), ...m.techStack]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [query]);

  const cleanClaim = slugifyUsername(query);

  const navigate = (href: string) => {
    setOpen(false);
    setQuery("");
    router.push(href);
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-4 pt-[12vh] backdrop-blur-sm"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-white/15 bg-[#0D0D12] shadow-2xl shadow-black/80"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3.5">
          <Search className="h-4 w-4 text-emerald-400" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              locale === "zh"
                ? "搜索独立开发者、产品、或输入用户名抢注短链..."
                : "Jump to maker, product, story, or type handle to claim..."
            }
            className="w-full bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close command palette"
            className="rounded-lg p-1 text-zinc-500 hover:bg-white/5 hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[380px] overflow-y-auto p-2">
          {cleanClaim && (
            <button
              type="button"
              onClick={() =>
                navigate(`/dashboard?claim=${encodeURIComponent(cleanClaim)}`)
              }
              className="mb-2 flex w-full items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-left transition-colors hover:bg-emerald-500/20"
            >
              <div className="flex items-center gap-2.5">
                <Sparkles className="h-4 w-4 text-emerald-400" />
                <span className="font-mono text-xs font-semibold text-emerald-300">
                  {locale === "zh" ? "抢注短链 " : "Claim "}
                  indiehackers.cv/{cleanClaim}
                </span>
              </div>
              <ArrowRight className="h-4 w-4 text-emerald-400" />
            </button>
          )}

          <div className="px-2.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            {locale === "zh" ? "独立开发者履历" : "Indie Hacker CVs"}
          </div>
          {results.map((m) => (
            <button
              key={m.username}
              type="button"
              onClick={() => navigate(`/${m.username}`)}
              className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-white/[0.06]"
            >
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br text-[11px] font-bold text-white ${m.avatarGradient}`}
                >
                  {m.avatarInitials}
                </span>
                <div>
                  <div className="text-xs font-semibold text-zinc-100">
                    {m.name}{" "}
                    <span className="font-mono text-zinc-500">
                      /{m.username}
                    </span>
                  </div>
                  <div className="line-clamp-1 text-[11px] text-zinc-500">
                    {tText(m.tagline)}
                  </div>
                </div>
              </div>
              <span className="font-mono text-xs font-semibold text-emerald-400">
                {formatMrr(m.totalMrr)}/mo
              </span>
            </button>
          ))}

          <div className="mt-2 border-t border-white/10 pt-2">
            <div className="px-2.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              {locale === "zh" ? "快捷导航" : "Quick Actions"}
            </div>
            <button
              type="button"
              onClick={() => navigate("/stories")}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-white/[0.06] hover:text-white"
            >
              <BookOpen className="h-3.5 w-3.5 text-emerald-400" />
              <span>
                {locale === "zh"
                  ? "浏览全部独立开发者故事与拆解"
                  : "Browse All Founder Stories & Playbooks"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-white/[0.06] hover:text-white"
            >
              <User className="h-3.5 w-3.5 text-cyan-400" />
              <span>
                {locale === "zh"
                  ? "打开工作台 · CV / 周五战报 / AI 采集"
                  : "Open Studio · CV, Friday Digest & AI Curator"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => navigate("/submit")}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-white/[0.06] hover:text-white"
            >
              <Send className="h-3.5 w-3.5 text-amber-400" />
              <span>
                {locale === "zh"
                  ? "投稿你的独立产品与故事（免费收录）"
                  : "Submit Your Indie Project & Story"}
              </span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-white/10 bg-black/30 px-4 py-2 font-mono text-[10px] text-zinc-500">
          <span className="inline-flex items-center gap-1.5">
            <Terminal className="h-3 w-3 text-emerald-500" />
            indiehackers.cv
          </span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
}
