"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Bot,
  Check,
  Compass,
  Copy,
  Crown,
  ExternalLink,
  Globe,
  Loader2,
  Lock,
  Search,
  Send,
  Sparkles,
  Terminal,
  ThumbsDown,
  ThumbsUp,
  User,
  Wrench,
  X,
} from "lucide-react";
import { CURATED_MAKERS } from "@/data/curated-makers";
import {
  AI_COST_RULES,
  CHANNEL_PLAYBOOK,
  IOS_INDIE_PLAYBOOK,
  PAYMENT_COMPARISON,
  RISK_OPS_PLAYBOOK,
  ROADMAP_STAGES,
  TOOLKIT_ITEMS,
} from "@/data/indie-toolkit";
import { useI18n } from "@/lib/i18n/context";
import { formatMrr, slugifyUsername } from "@/lib/utils";

type PaletteMode = "search" | "agent";

interface ToolkitSearchItem {
  id: string;
  titleZh: string;
  titleEn: string;
  subtitleZh: string;
  subtitleEn: string;
  badgeZh: string;
  badgeEn: string;
  href: string;
  keywords: string;
}

interface AgentReference {
  title: string;
  href: string;
  badge: string;
}

interface WebResearchSource {
  title: string;
  url: string;
  source: string;
}

interface AgentQuota {
  used: number;
  limit: number | null;
  remaining: number | null;
  isPro: boolean;
}

const STARTER_PROMPTS = {
  zh: [
    "无海外公司怎么做收款和 V2EX/小红书冷启动？",
    "用 Next.js / SwiftUI 月入 $5k–$20k 的真实案例？",
    "独立开发 AI 产品怎么控本、防羊毛党和防拒付？",
  ],
  en: [
    "How to accept global payments without a US LLC and launch cold-start?",
    "Real solo products making $5k–$20k/mo with Next.js or SwiftUI?",
    "How to control AI API costs, block free-tier abuse & avoid Stripe disputes?",
  ],
};

function renderInlineFormatted(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-zinc-950 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={i}
          className="rounded bg-zinc-200/80 px-1 py-0.5 font-mono text-[11px] text-emerald-700 dark:bg-white/10 dark:text-emerald-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

function buildToolkitIndex(): ToolkitSearchItem[] {
  const items: ToolkitSearchItem[] = [];

  for (const stage of ROADMAP_STAGES) {
    items.push({
      id: `stage-${stage.id}`,
      titleZh: `${stage.level} ${stage.title.zh}`,
      titleEn: `${stage.level} ${stage.title.en}`,
      subtitleZh: stage.subtitle.zh,
      subtitleEn: stage.subtitle.en,
      badgeZh: "成长路线图",
      badgeEn: "Roadmap",
      href: "/launch",
      keywords: [
        stage.level,
        stage.badge.zh,
        stage.badge.en,
        stage.title.zh,
        stage.title.en,
        stage.subtitle.zh,
        stage.subtitle.en,
        stage.pitfall.zh,
        stage.pitfall.en,
      ]
        .join(" ")
        .toLowerCase(),
    });
  }

  for (const ch of CHANNEL_PLAYBOOK) {
    items.push({
      id: `ch-${ch.id}`,
      titleZh: ch.name,
      titleEn: ch.name,
      subtitleZh: ch.bestFor.zh,
      subtitleEn: ch.bestFor.en,
      badgeZh: ch.region === "cn" ? "中文分发" : "出海分发",
      badgeEn: ch.region === "cn" ? "CN Channel" : "Global Channel",
      href: "/launch",
      keywords: [
        ch.name,
        ch.bestFor.zh,
        ch.bestFor.en,
        ch.playbook.zh,
        ch.playbook.en,
        "渠道 推广 冷启动 分发 marketing launch",
      ]
        .join(" ")
        .toLowerCase(),
    });
  }

  for (const pay of PAYMENT_COMPARISON) {
    items.push({
      id: `pay-${pay.provider}`,
      titleZh: pay.provider,
      titleEn: pay.provider,
      subtitleZh: `${pay.fees} · ${pay.bestFor.zh}`,
      subtitleEn: `${pay.fees} · ${pay.bestFor.en}`,
      badgeZh: "收款方案",
      badgeEn: "Payments",
      href: "/launch",
      keywords: [
        pay.provider,
        pay.mor.zh,
        pay.mor.en,
        pay.entityNeeded.zh,
        pay.entityNeeded.en,
        pay.fees,
        pay.bestFor.zh,
        pay.bestFor.en,
        "收款 支付 stripe creem paddle mor 税务",
      ]
        .join(" ")
        .toLowerCase(),
    });
  }

  for (const tool of TOOLKIT_ITEMS) {
    items.push({
      id: `tool-${tool.id}`,
      titleZh: tool.name,
      titleEn: tool.name,
      subtitleZh: tool.summary.zh,
      subtitleEn: tool.summary.en,
      badgeZh: tool.badge.zh,
      badgeEn: tool.badge.en,
      href: "/launch",
      keywords: [
        tool.name,
        tool.category,
        tool.badge.zh,
        tool.badge.en,
        tool.freeTier.zh,
        tool.freeTier.en,
        tool.summary.zh,
        tool.summary.en,
        tool.whenToUse.zh,
        tool.whenToUse.en,
      ]
        .join(" ")
        .toLowerCase(),
    });
  }

  for (let i = 0; i < AI_COST_RULES.length; i++) {
    const r = AI_COST_RULES[i];
    items.push({
      id: `aicost-${i}`,
      titleZh: r.title.zh,
      titleEn: r.title.en,
      subtitleZh: r.detail.zh,
      subtitleEn: r.detail.en,
      badgeZh: "AI 控本",
      badgeEn: "AI Cost",
      href: "/launch",
      keywords: [r.title.zh, r.title.en, r.detail.zh, r.detail.en, "ai api 成本 控本 token 限流"]
        .join(" ")
        .toLowerCase(),
    });
  }

  for (let i = 0; i < IOS_INDIE_PLAYBOOK.length; i++) {
    const r = IOS_INDIE_PLAYBOOK[i];
    items.push({
      id: `ios-${i}`,
      titleZh: r.title.zh,
      titleEn: r.title.en,
      subtitleZh: r.detail.zh,
      subtitleEn: r.detail.en,
      badgeZh: "iOS 实战",
      badgeEn: "iOS",
      href: "/launch",
      keywords: [r.title.zh, r.title.en, r.detail.zh, r.detail.en, "ios app store aso storekit 订阅 提审"]
        .join(" ")
        .toLowerCase(),
    });
  }

  for (let i = 0; i < RISK_OPS_PLAYBOOK.length; i++) {
    const r = RISK_OPS_PLAYBOOK[i];
    items.push({
      id: `risk-${i}`,
      titleZh: r.title.zh,
      titleEn: r.title.en,
      subtitleZh: r.detail.zh,
      subtitleEn: r.detail.en,
      badgeZh: "风控运维",
      badgeEn: "Ops & Risk",
      href: "/launch",
      keywords: [r.title.zh, r.title.en, r.detail.zh, r.detail.en, "风控 运维 监控 拒付 封号 密钥 sentry uptime"]
        .join(" ")
        .toLowerCase(),
    });
  }

  return items;
}

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [wideDrawer, setWideDrawer] = useState(false);
  const [mode, setMode] = useState<PaletteMode>("search");
  const [query, setQuery] = useState("");
  const [agentInput, setAgentInput] = useState("");
  const [agentLoading, setAgentLoading] = useState(false);
  const [agentAnswer, setAgentAnswer] = useState<string | null>(null);
  const [agentMessages, setAgentMessages] = useState<
    {
      role: "user" | "assistant";
      content: string;
      interactionId?: string;
      question?: string;
      rating?: "up" | "down";
      reason?: string;
      streaming?: boolean;
    }[]
  >([]);
  const [agentRefs, setAgentRefs] = useState<AgentReference[]>([]);
  const [agentFollowUps, setAgentFollowUps] = useState<string[]>([]);
  const [copiedMsgIdx, setCopiedMsgIdx] = useState<number | null>(null);
  const [feedbackOpenIdx, setFeedbackOpenIdx] = useState<number | null>(null);
  const [agentWebSources, setAgentWebSources] = useState<WebResearchSource[]>([]);
  const [webResearch, setWebResearch] = useState(false);
  const [agentProRequired, setAgentProRequired] = useState(false);
  const [agentQuota, setAgentQuota] = useState<AgentQuota | null>(null);
  const [agentError, setAgentError] = useState<string | null>(null);
  const [agentAuthRequired, setAgentAuthRequired] = useState(false);
  const [agentQuotaExceeded, setAgentQuotaExceeded] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const agentScrollRef = useRef<HTMLDivElement | null>(null);
  const askAgentRef = useRef<(rawQuestion?: string) => Promise<void>>(async () => {});

  const router = useRouter();
  const { locale, tText } = useI18n();
  const isZh = locale === "zh";

  const toolkitIndex = useMemo(() => buildToolkitIndex(), []);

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
    const onOpenAgent = (evt: Event) => {
      const detail = (evt as CustomEvent<{ prompt?: string; wide?: boolean }>).detail;
      setMode("agent");
      setWideDrawer(Boolean(detail?.wide));
      setOpen(true);
      if (detail?.prompt && detail.prompt.trim().length >= 2) {
        void askAgentRef.current(detail.prompt.trim());
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("ihcv:open-cmd", onCustomOpen);
    window.addEventListener("ihcv:open-agent", onOpenAgent);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("ihcv:open-cmd", onCustomOpen);
      window.removeEventListener("ihcv:open-agent", onOpenAgent);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open, mode]);

  const makerResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CURATED_MAKERS.slice(0, 4);
    return CURATED_MAKERS.filter((m) =>
      [m.name, m.username, ...m.products.map((p) => p.name), ...m.techStack]
        .join(" ")
        .toLowerCase()
        .includes(q)
    ).slice(0, 6);
  }, [query]);

  const toolkitResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return toolkitIndex.slice(0, 3);
    const terms = q.split(/\s+/).filter(Boolean);
    return toolkitIndex
      .filter((item) => terms.every((t) => item.keywords.includes(t)))
      .slice(0, 6);
  }, [query, toolkitIndex]);

  const cleanClaim = slugifyUsername(query);

  const navigate = (href: string) => {
    setOpen(false);
    setQuery("");
    router.push(href);
  };

  const openSubmitModal = () => {
    setOpen(false);
    setQuery("");
    window.dispatchEvent(new Event("ihcv:open-submit"));
  };

  const openAuthModal = () => {
    setOpen(false);
    window.dispatchEvent(new Event("ihcv:open-auth"));
  };

  const askAgent = async (rawQuestion?: string) => {
    const q = (rawQuestion ?? agentInput).trim();
    if (q.length < 2 || agentLoading) return;
    if (rawQuestion !== undefined) {
      setAgentInput(q);
    }

    setMode("agent");
    setAgentLoading(true);
    setAgentError(null);
    setAgentAuthRequired(false);
    setAgentQuotaExceeded(false);
    setAgentProRequired(false);

    const recentHistory = agentMessages
      .filter((m) => !m.streaming && m.content.trim().length > 0)
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }));
    setAgentInput("");
    setAgentFollowUps([]);
    setAgentMessages((prev) => [...prev, { role: "user", content: q }]);
    setTimeout(() => {
      agentScrollRef.current?.scrollTo({
        top: agentScrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }, 20);

    const rollbackUserMsg = () => {
      setAgentMessages((prev) => prev.slice(0, -1));
    };

    try {
      const res = await fetch("/api/ai/indie-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q,
          locale,
          webResearch,
          stream: true,
          history: recentHistory,
        }),
      });

      const contentType = res.headers.get("content-type") || "";
      if (res.ok && contentType.includes("text/event-stream") && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buf = "";
        let addedAssistantBubble = false;
        let streamedText = "";

        const ensureAssistantBubble = (metaId?: string) => {
          if (addedAssistantBubble) return;
          addedAssistantBubble = true;
          setAgentMessages((prev) => [
            ...prev,
            {
              role: "assistant",
              content: "",
              interactionId: metaId,
              question: q,
              streaming: true,
            },
          ]);
        };

        const updateAssistantBubble = (
          patch: Partial<{
            content: string;
            interactionId: string;
            streaming: boolean;
          }>
        ) => {
          setAgentMessages((prev) => {
            if (prev.length === 0) return prev;
            const last = prev[prev.length - 1];
            if (last.role !== "assistant") return prev;
            return [...prev.slice(0, -1), { ...last, ...patch }];
          });
        };

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          const frames = buf.split("\n\n");
          buf = frames.pop() || "";

          for (const frame of frames) {
            const eventMatch = frame.match(/^event:\s*(.+)$/m);
            const dataMatch = frame.match(/^data:\s*(.+)$/m);
            if (!dataMatch) continue;
            const eventName = eventMatch ? eventMatch[1].trim() : "message";
            let payload: Record<string, unknown> = {};
            try {
              payload = JSON.parse(dataMatch[1]);
            } catch {
              continue;
            }

            if (eventName === "meta") {
              ensureAssistantBubble(
                typeof payload.interactionId === "string"
                  ? payload.interactionId
                  : undefined
              );
              if (Array.isArray(payload.references)) {
                setAgentRefs(payload.references as AgentReference[]);
              }
              if (Array.isArray(payload.webSources)) {
                setAgentWebSources(payload.webSources as WebResearchSource[]);
              }
              if (payload.quota) {
                setAgentQuota(payload.quota as AgentQuota);
              }
            } else if (eventName === "token") {
              const delta = typeof payload.delta === "string" ? payload.delta : "";
              if (!delta) continue;
              ensureAssistantBubble();
              streamedText += delta;
              setAgentAnswer(streamedText);
              updateAssistantBubble({ content: streamedText, streaming: true });
              agentScrollRef.current?.scrollTo({
                top: agentScrollRef.current.scrollHeight,
              });
            } else if (eventName === "done") {
              const finalAnswer =
                typeof payload.answer === "string"
                  ? payload.answer
                  : streamedText;
              const finalId =
                typeof payload.interactionId === "string"
                  ? payload.interactionId
                  : undefined;
              ensureAssistantBubble(finalId);
              setAgentAnswer(finalAnswer);
              updateAssistantBubble({
                content: finalAnswer,
                interactionId: finalId,
                streaming: false,
              });
              setAgentRefs(
                Array.isArray(payload.references)
                  ? (payload.references as AgentReference[])
                  : []
              );
              setAgentFollowUps(
                Array.isArray(payload.followUps)
                  ? (payload.followUps as string[])
                  : []
              );
              setAgentWebSources(
                Array.isArray(payload.webSources)
                  ? (payload.webSources as WebResearchSource[])
                  : []
              );
              if (payload.quota) {
                setAgentQuota(payload.quota as AgentQuota);
              }
              setTimeout(() => {
                agentScrollRef.current?.scrollTo({
                  top: agentScrollRef.current.scrollHeight,
                  behavior: "smooth",
                });
              }, 30);
            }
          }
        }
        return;
      }

      const data = await res.json().catch(() => ({}));

      if (res.status === 401) {
        rollbackUserMsg();
        setAgentAuthRequired(true);
        setAgentRefs([]);
        setAgentWebSources([]);
        return;
      }

      if (res.status === 403 && data.code === "PRO_REQUIRED") {
        rollbackUserMsg();
        setAgentProRequired(true);
        setAgentError(
          data.error ||
            (isZh
              ? "实时联网 Research 仅限 Pro / 早鸟终身版使用。"
              : "Live Web Research is a Pro / Lifetime feature.")
        );
        return;
      }

      if (res.status === 429) {
        rollbackUserMsg();
        setAgentQuotaExceeded(true);
        setAgentError(
          data.error ||
            (isZh
              ? "今日免费次数已用完，升级 Pro 解锁无限提问。"
              : "Daily free quota reached. Upgrade to Pro for unlimited queries.")
        );
        if (data.quota) setAgentQuota(data.quota);
        return;
      }

      if (!res.ok) {
        rollbackUserMsg();
        setAgentError(
          data.error ||
            (isZh ? "请求失败，请稍后重试。" : "Request failed, please try again.")
        );
        return;
      }

      const nextAnswer = data.answer || "";
      setAgentAnswer(nextAnswer);
      setAgentMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: nextAnswer,
          interactionId:
            typeof data.interactionId === "string"
              ? data.interactionId
              : undefined,
          question: q,
        },
      ]);
      setAgentRefs(Array.isArray(data.references) ? data.references : []);
      setAgentFollowUps(Array.isArray(data.followUps) ? data.followUps : []);
      setAgentWebSources(Array.isArray(data.webSources) ? data.webSources : []);
      if (data.quota) setAgentQuota(data.quota);
      setTimeout(() => {
        agentScrollRef.current?.scrollTo({
          top: agentScrollRef.current.scrollHeight,
          behavior: "smooth",
        });
      }, 40);
    } catch {
      rollbackUserMsg();
      setAgentError(
        isZh
          ? "网络异常，请稍后再试。"
          : "Network error, please try again shortly."
      );
    } finally {
      setAgentLoading(false);
    }
  };

  const submitFeedback = async (
    idx: number,
    rating: "up" | "down",
    reason?: string
  ) => {
    const msg = agentMessages[idx];
    if (!msg || msg.role !== "assistant" || !msg.interactionId) return;
    setAgentMessages((prev) =>
      prev.map((m, i) => (i === idx ? { ...m, rating, reason } : m))
    );
    if (rating === "up" || reason) {
      setFeedbackOpenIdx(null);
    } else if (rating === "down") {
      setFeedbackOpenIdx(idx);
    }
    try {
      await fetch("/api/ai/indie-agent/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          interactionId: msg.interactionId,
          rating,
          reason,
          question: msg.question,
          answer: msg.content.slice(0, 500),
        }),
      });
    } catch {
      // non-blocking
    }
  };

  askAgentRef.current = askAgent;

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isZh ? "全站搜索与独立开发 Agent" : "Global Search and Indie Agent"}
      className="fixed inset-0 z-[100] flex min-h-dvh items-start justify-center bg-black/60 px-3 pt-[4dvh] backdrop-blur-sm sm:px-4 sm:pt-[10vh] dark:bg-black/75"
      onClick={() => setOpen(false)}
    >
      <div
        className={`flex max-h-[86dvh] w-full flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl shadow-black/20 transition-colors dark:border-white/15 dark:bg-[#0D0D12] dark:shadow-black/80 ${
          wideDrawer && mode === "agent" ? "max-w-4xl" : "max-w-2xl"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mode Switcher Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-50/80 px-3 py-2 dark:border-white/10 dark:bg-white/[0.02]">
          <div className="inline-flex rounded-xl border border-zinc-200 bg-white p-0.5 dark:border-white/10 dark:bg-black/40">
            <button
              type="button"
              onClick={() => setMode("search")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors sm:px-3 ${
                mode === "search"
                  ? "bg-zinc-900 text-white dark:bg-white/15 dark:text-white"
                  : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
              }`}
            >
              <Search className="h-3.5 w-3.5" />
              {isZh ? "全站搜索" : "Search"}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("agent");
                if (!agentInput && query.trim().length >= 2) {
                  setAgentInput(query.trim());
                }
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors sm:px-3 ${
                mode === "agent"
                  ? "bg-emerald-600 text-white dark:bg-emerald-500/25 dark:text-emerald-300"
                  : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
              }`}
            >
              <Bot className="h-3.5 w-3.5" />
              {isZh ? "独立开发 Agent" : "Indie Agent"}
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {mode === "agent" && agentMessages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setAgentMessages([]);
                  setAgentAnswer(null);
                  setAgentRefs([]);
                  setAgentFollowUps([]);
                  setFeedbackOpenIdx(null);
                  setAgentWebSources([]);
                  setAgentError(null);
                }}
                className="rounded-lg border border-zinc-200 px-2 py-1 font-mono text-[10px] font-semibold text-zinc-500 hover:text-zinc-900 dark:border-white/10 dark:text-zinc-400 dark:hover:text-white"
              >
                {isZh ? "新对话" : "Reset"}
              </button>
            )}
            {mode === "agent" && agentQuota && (
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 sm:px-2.5 dark:text-emerald-300">
                {agentQuota.isPro
                  ? isZh
                    ? "Pro 无限"
                    : "Pro"
                  : isZh
                    ? `${agentQuota.remaining}/${agentQuota.limit}`
                    : `${agentQuota.remaining}/${agentQuota.limit}`}
              </span>
            )}
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close command palette"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-200/70 hover:text-zinc-900 dark:hover:bg-white/10 dark:hover:text-zinc-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Input Row */}
        {mode === "search" ? (
          <div className="flex items-center gap-3 border-b border-zinc-200 px-4 py-3.5 dark:border-white/10">
            <Search className="h-4 w-4 shrink-0 text-emerald-500" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isZh
                  ? "搜项目、开发者、收款/出海工具箱，或输入短链..."
                  : "Search makers, projects, toolkit, or handle..."
              }
              className="w-full bg-transparent text-base text-zinc-900 placeholder:text-xs placeholder:text-zinc-400 focus:outline-none sm:text-sm sm:placeholder:text-sm dark:text-zinc-100 dark:placeholder:text-zinc-500"
            />
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void askAgent();
            }}
            className="flex items-center gap-2.5 border-b border-zinc-200 px-4 py-3 dark:border-white/10"
          >
            <Sparkles className="h-4 w-4 shrink-0 text-emerald-500" />
            <input
              ref={inputRef}
              type="text"
              value={agentInput}
              onChange={(e) => setAgentInput(e.target.value)}
              placeholder={
                isZh
                  ? "输入你的独立开发实战问题..."
                  : "Ask any indie hacking question..."
              }
              className="w-full bg-transparent text-base text-zinc-900 placeholder:text-xs placeholder:text-zinc-400 focus:outline-none sm:text-sm sm:placeholder:text-sm dark:text-zinc-100 dark:placeholder:text-zinc-500"
            />
            <button
              type="button"
              onClick={() => setWebResearch((v) => !v)}
              title={
                isZh
                  ? "开启后实时结合全网 HN/GitHub/Web 检索（Pro 专属）"
                  : "Combine live web research with site data (Pro only)"
              }
              className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border px-2 font-mono text-[10px] font-semibold transition-colors ${
                webResearch
                  ? "border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  : "border-zinc-200 bg-zinc-50 text-zinc-500 hover:text-zinc-900 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400 dark:hover:text-zinc-200"
              }`}
            >
              <Globe className="h-3 w-3" />
              <span className="hidden sm:inline">
                {isZh ? "联网 Research" : "Web Research"}
              </span>
              <span className="rounded bg-amber-500/20 px-1 text-[9px] font-bold text-amber-600 dark:text-amber-300">
                PRO
              </span>
            </button>
            <button
              type="submit"
              disabled={agentLoading || agentInput.trim().length < 2}
              aria-label={isZh ? "发送提问" : "Ask Agent"}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white transition-colors hover:bg-emerald-500 disabled:opacity-40"
            >
              {agentLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ArrowRight className="h-4 w-4" />
              )}
            </button>
          </form>
        )}

        {/* Body */}
        {mode === "search" ? (
          <div className="max-h-[420px] overflow-y-auto p-2">
            {query.trim().length >= 2 && (
              <button
                type="button"
                onClick={() => void askAgent(query.trim())}
                className="mb-2 flex w-full items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-left transition-colors hover:bg-emerald-500/15"
              >
                <div className="flex items-center gap-2.5">
                  <Bot className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span className="line-clamp-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                    {isZh
                      ? `让独立开发 Agent 回答「${query.trim()}」`
                      : `Ask Indie Agent: "${query.trim()}"`}
                  </span>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              </button>
            )}

            {cleanClaim && !query.includes(" ") && query.trim().length <= 24 && (
              <button
                type="button"
                onClick={() =>
                  navigate(`/dashboard?claim=${encodeURIComponent(cleanClaim)}`)
                }
                className="mb-2 flex w-full items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-left transition-colors hover:bg-zinc-100 dark:border-white/10 dark:bg-white/[0.03] dark:hover:bg-white/[0.07]"
              >
                <div className="flex items-center gap-2.5">
                  <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
                  <span className="font-mono text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                    {isZh ? "抢注短链 " : "Claim "}
                    indiehackers.cv/{cleanClaim}
                  </span>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-zinc-400" />
              </button>
            )}

            {/* Toolkit Results */}
            {toolkitResults.length > 0 && (
              <div className="mb-2">
                <div className="px-2.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  {isZh ? "独立开发工具箱 · 渠道 / 收款 / 控本 / iOS" : "Indie Toolkit · Playbooks & Stack"}
                </div>
                {toolkitResults.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.href)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                        <Wrench className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                          {isZh ? item.titleZh : item.titleEn}
                        </div>
                        <div className="line-clamp-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                          {isZh ? item.subtitleZh : item.subtitleEn}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[10px] text-zinc-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400">
                      {isZh ? item.badgeZh : item.badgeEn}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Maker CVs */}
            {makerResults.length > 0 && (
              <div>
                <div className="px-2.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  {isZh ? "独立开发者履历 & 案例" : "Indie Hacker CVs & Stories"}
                </div>
                {makerResults.map((m) => (
                  <button
                    key={m.username}
                    type="button"
                    onClick={() => navigate(`/${m.username}`)}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition-colors hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-[11px] font-bold text-white ${m.avatarGradient}`}
                      >
                        {m.avatarInitials}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                          {m.name}{" "}
                          <span className="font-mono text-zinc-400 dark:text-zinc-500">
                            /{m.username}
                          </span>
                        </div>
                        <div className="line-clamp-1 text-[11px] text-zinc-500">
                          {tText(m.tagline)}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      {m.totalMrr > 0
                        ? `${formatMrr(m.totalMrr)}${isZh ? "/月" : "/mo"}`
                        : isZh
                          ? "创作者"
                          : "Builder"}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Quick Actions */}
            <div className="mt-2 border-t border-zinc-200 pt-2 dark:border-white/10">
              <div className="px-2.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                {isZh ? "快捷导航" : "Quick Actions"}
              </div>
              <button
                type="button"
                onClick={() => navigate("/launch")}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-white"
              >
                <Compass className="h-3.5 w-3.5 text-emerald-500" />
                <span>
                  {isZh
                    ? "打开独立开发工具箱（路线图 / 落地页体检 / 6 平台文案 / 工具栈）"
                    : "Open Indie Toolkit (Roadmap / Page Roast / 6-Platform Copy / Stack)"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => navigate("/stories")}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-white"
              >
                <BookOpen className="h-3.5 w-3.5 text-cyan-500" />
                <span>
                  {isZh
                    ? "浏览全部独立开发者故事与拆解"
                    : "Browse All Founder Stories & Playbooks"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => navigate("/dashboard")}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-white"
              >
                <User className="h-3.5 w-3.5 text-indigo-500" />
                <span>
                  {isZh
                    ? "打开工作台 · 个人 CV / 收入验真 / 产品管理"
                    : "Open Studio · CV, MRR Verification & Products"}
                </span>
              </button>
              <button
                type="button"
                onClick={openSubmitModal}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-white"
              >
                <Send className="h-3.5 w-3.5 text-amber-500" />
                <span>
                  {isZh
                    ? "投稿你的独立产品与故事（免费收录）"
                    : "Submit Your Indie Project & Story"}
                </span>
              </button>
            </div>
          </div>
        ) : (
          /* Agent Mode Body */
          <div ref={agentScrollRef} className="max-h-[440px] overflow-y-auto p-4">
            {/* Starter Prompts */}
            {agentMessages.length === 0 && !agentAnswer && !agentLoading && !agentAuthRequired && !agentQuotaExceeded && !agentProRequired && (
              <div className="space-y-2.5">
                <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  {isZh
                    ? "试试这些实战问题（基于本站真实案例 + 工具箱知识库）"
                    : "Try asking (grounded in real stories + Indie Toolkit)"}
                </div>
                <div className="grid gap-2">
                  {(isZh ? STARTER_PROMPTS.zh : STARTER_PROMPTS.en).map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void askAgent(prompt)}
                      className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-left text-xs font-medium text-zinc-700 transition-colors hover:border-emerald-500/40 hover:bg-emerald-500/5 hover:text-zinc-950 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:text-white"
                    >
                      <span>{prompt}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                    </button>
                  ))}
                </div>
                <p className="pt-1 text-[11px] text-zinc-500">
                  {isZh
                    ? "免登录可先免费试问 2 次；登录后免费用户每日 10 次 + 支持多轮追问与个人履历上下文，Pro 无限次。"
                    : "Try 2 free queries without signing in · Signed-in users get 10/day + multi-turn memory & profile context."}
                </p>
              </div>
            )}

            {/* First-turn Loading (only when no messages exist yet) */}
            {agentLoading && agentMessages.length === 0 && (
              <div className="flex flex-col items-center justify-center gap-2.5 py-10 text-center">
                <Loader2 className="h-6 w-6 animate-spin text-emerald-500" />
                <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  {isZh
                    ? "正在检索本站案例库、24 节深度教程与工具箱..."
                    : "Searching founder stories, 24 deep guides & toolkit..."}
                </p>
              </div>
            )}

            {/* 401 Sign-in Prompt */}
            {agentAuthRequired && !agentLoading && (
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-5 text-center dark:border-white/10 dark:bg-white/[0.03]">
                <Lock className="mx-auto mb-2.5 h-6 w-6 text-emerald-500" />
                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {isZh
                    ? "登录后即可免费使用独立开发 Agent"
                    : "Sign in to use the Indie Hacker Agent"}
                </p>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  {isZh
                    ? "免费账号每天 10 次提问额度，防止恶意刷接口；Pro / 终身版无限次。"
                    : "Free accounts get 10 queries/day · Pro & Lifetime unlock unlimited access."}
                </p>
                <button
                  type="button"
                  onClick={openAuthModal}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-500"
                >
                  {isZh ? "立即登录" : "Sign in now"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* 429 Quota Exceeded */}
            {agentQuotaExceeded && !agentLoading && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-5 text-center">
                <Crown className="mx-auto mb-2.5 h-6 w-6 text-amber-500" />
                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {isZh ? "今日免费额度已用完（10/10）" : "Daily free limit reached (10/10)"}
                </p>
                <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-300">
                  {agentError}
                </p>
                <button
                  type="button"
                  onClick={() => navigate("/pricing")}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-amber-400"
                >
                  {isZh ? "升级 Pro 解锁无限问答" : "Upgrade to Pro"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* 403 Pro Required for Live Web Research */}
            {agentProRequired && !agentLoading && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-5 text-center">
                <Globe className="mx-auto mb-2.5 h-6 w-6 text-amber-500" />
                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {isZh
                    ? "实时联网 Research 仅限 Pro / 早鸟终身版"
                    : "Live Web Research is a Pro / Lifetime Feature"}
                </p>
                <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-300">
                  {agentError}
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigate("/pricing")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-amber-400"
                  >
                    {isZh ? "升级 Pro / $39 终身版" : "Upgrade to Pro / $39 Lifetime"}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWebResearch(false);
                      setAgentProRequired(false);
                      setAgentError(null);
                    }}
                    className="inline-flex items-center rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-white/15 dark:bg-white/[0.05] dark:text-zinc-200"
                  >
                    {isZh ? "切回站内免费模式" : "Use Free Site Mode"}
                  </button>
                </div>
              </div>
            )}

            {/* Generic Error */}
            {agentError &&
              !agentQuotaExceeded &&
              !agentAuthRequired &&
              !agentProRequired &&
              !agentLoading && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-700 dark:text-red-300">
                {agentError}
              </div>
            )}

            {/* Multi-Turn Conversation + In-Site References */}
            {agentMessages.length > 0 && (
              <div className="space-y-3">
                {agentMessages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={
                      msg.role === "user"
                        ? "ml-8 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-950 dark:text-emerald-100"
                        : "group relative rounded-xl border border-zinc-200 bg-zinc-50/80 p-4 text-xs leading-relaxed text-zinc-800 whitespace-pre-wrap dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-200"
                    }
                  >
                    {msg.role === "assistant" ? (
                      <>
                        {msg.content ? (
                          renderInlineFormatted(msg.content)
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-zinc-400">
                            <Loader2 className="h-3 w-3 animate-spin text-emerald-500" />
                            {isZh ? "正在思考并生成回答..." : "Thinking..."}
                          </span>
                        )}
                        {msg.streaming && msg.content && (
                          <span className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse rounded-xs bg-emerald-500 align-middle" />
                        )}
                      </>
                    ) : (
                      msg.content
                    )}
                    {msg.role === "assistant" && !msg.streaming && (
                      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-zinc-200/70 pt-2 dark:border-white/10">
                        <div className="flex items-center gap-1">
                          {msg.interactionId && (
                            <>
                              <button
                                type="button"
                                aria-label={isZh ? "回答有帮助" : "Helpful"}
                                onClick={() => void submitFeedback(idx, "up")}
                                className={`inline-flex h-6 w-6 items-center justify-center rounded-md border transition-colors ${
                                  msg.rating === "up"
                                    ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                                    : "border-zinc-200/80 bg-white/80 text-zinc-400 hover:text-zinc-900 dark:border-white/10 dark:bg-black/30 dark:hover:text-white"
                                }`}
                              >
                                <ThumbsUp className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                aria-label={isZh ? "回答需改进" : "Needs improvement"}
                                onClick={() => void submitFeedback(idx, "down")}
                                className={`inline-flex h-6 w-6 items-center justify-center rounded-md border transition-colors ${
                                  msg.rating === "down"
                                    ? "border-amber-500/50 bg-amber-500/15 text-amber-600 dark:text-amber-300"
                                    : "border-zinc-200/80 bg-white/80 text-zinc-400 hover:text-zinc-900 dark:border-white/10 dark:bg-black/30 dark:hover:text-white"
                                }`}
                              >
                                <ThumbsDown className="h-3 w-3" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            aria-label={isZh ? "复制回答" : "Copy answer"}
                            onClick={() => {
                              void navigator.clipboard.writeText(msg.content);
                              setCopiedMsgIdx(idx);
                              setTimeout(() => setCopiedMsgIdx(null), 1600);
                            }}
                            className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-zinc-200/80 bg-white/80 text-zinc-400 transition-colors hover:text-zinc-900 dark:border-white/10 dark:bg-black/30 dark:hover:text-white"
                          >
                            {copiedMsgIdx === idx ? (
                              <Check className="h-3 w-3 text-emerald-500" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                        </div>
                        {msg.rating && (
                          <span className="font-mono text-[10px] text-zinc-400">
                            {msg.rating === "up"
                              ? isZh
                                ? "已记录，感谢反馈"
                                : "Thanks for the feedback"
                              : msg.reason
                                ? isZh
                                  ? `已记录：${msg.reason}`
                                  : `Logged: ${msg.reason}`
                                : isZh
                                  ? "已记录，可选原因："
                                  : "Logged — pick a reason:"}
                          </span>
                        )}
                      </div>
                    )}
                    {msg.role === "assistant" && feedbackOpenIdx === idx && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {(isZh
                          ? ["不够准确", "太泛没落地", "链接不相关"]
                          : ["Inaccurate", "Too generic", "Wrong links"]
                        ).map((reason) => (
                          <button
                            key={reason}
                            type="button"
                            onClick={() => void submitFeedback(idx, "down", reason)}
                            className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-medium text-amber-700 transition-colors hover:bg-amber-500/20 dark:text-amber-300"
                          >
                            {reason}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                {agentLoading &&
                  agentMessages[agentMessages.length - 1]?.role !== "assistant" && (
                  <div className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50/80 px-3.5 py-2.5 text-xs text-zinc-500 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-400">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-500" />
                    <span>
                      {isZh
                        ? "正在检索案例库与深度教程并思考回答..."
                        : "Searching stories & guides to answer..."}
                    </span>
                  </div>
                )}

                {!agentLoading && agentFollowUps.length > 0 && (
                  <div>
                    <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                      {isZh ? "继续追问" : "Suggested Follow-ups"}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {agentFollowUps.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => void askAgent(q)}
                          className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/[0.07] px-3 py-1 text-[11px] font-medium text-emerald-800 transition-colors hover:border-emerald-500/60 hover:bg-emerald-500/15 dark:text-emerald-300"
                        >
                          <span>{q}</span>
                          <ArrowRight className="h-3 w-3 shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {agentWebSources.length > 0 && (
                  <div>
                    <div className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                      {isZh ? "🌐 实时联网 Research 来源" : "🌐 Live Web Research Sources"}
                    </div>
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {agentWebSources.map((src) => (
                        <a
                          key={src.url}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/25 bg-amber-500/[0.05] px-3 py-2 text-left transition-colors hover:border-amber-500/50"
                        >
                          <div className="min-w-0">
                            <div className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                              {src.title}
                            </div>
                            <div className="font-mono text-[10px] text-amber-600 dark:text-amber-400">
                              {src.source}
                            </div>
                          </div>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {agentRefs.length > 0 && (
                  <div>
                    <div className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                      {isZh ? "站内参考资料（点击直达）" : "Referenced on indiehackers.cv"}
                    </div>
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {agentRefs.map((ref) => (
                        <button
                          key={`${ref.href}-${ref.title}`}
                          type="button"
                          onClick={() => navigate(ref.href)}
                          className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-left transition-colors hover:border-emerald-500/40 hover:bg-emerald-500/5 dark:border-white/10 dark:bg-white/[0.02] dark:hover:bg-white/[0.06]"
                        >
                          <div className="min-w-0">
                            <div className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                              {ref.title}
                            </div>
                            <div className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
                              {ref.badge}
                            </div>
                          </div>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-zinc-200 bg-zinc-50/80 px-4 py-2 font-mono text-[10px] text-zinc-500 dark:border-white/10 dark:bg-black/30">
          <span className="inline-flex items-center gap-1.5">
            <Terminal className="h-3 w-3 text-emerald-500" />
            indiehackers.cv · ⌘K
          </span>
          <span>
            {mode === "agent"
              ? isZh
                ? "Enter 发送 · ESC 关闭"
                : "Enter to ask · ESC to close"
              : isZh
                ? "ESC 关闭"
                : "ESC to close"}
          </span>
        </div>
      </div>
    </div>
  );
}
