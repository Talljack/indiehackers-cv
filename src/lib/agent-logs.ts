import { readPrivateJson, writePrivateJson } from "@/lib/app-store";

const LOGS_PATH = "agent-logs/interactions.json";
const MAX_LOGS = 300;

export interface AgentInteractionLog {
  id: string;
  createdAt: string;
  question: string;
  answerSnippet: string;
  locale: "zh" | "en";
  tier: "guest" | "free" | "pro";
  webResearch: boolean;
  offTopic: boolean;
  usedFallback: boolean;
  latencyMs: number;
  refCount: number;
  webCount: number;
  followUpCount: number;
  refs: string[];
  rating?: "up" | "down";
  reason?: string;
  ratedAt?: string;
}

interface StoredAgentLogs {
  updatedAt: string;
  items: AgentInteractionLog[];
}

const EMPTY_STORE: StoredAgentLogs = {
  updatedAt: "",
  items: [],
};

export async function recordAgentInteraction(
  entry: AgentInteractionLog
): Promise<boolean> {
  try {
    const store = await readPrivateJson<StoredAgentLogs>(LOGS_PATH, EMPTY_STORE);
    const nextItems = [entry, ...(Array.isArray(store.items) ? store.items : [])].slice(
      0,
      MAX_LOGS
    );
    return await writePrivateJson<StoredAgentLogs>(LOGS_PATH, {
      updatedAt: new Date().toISOString(),
      items: nextItems,
    });
  } catch {
    return false;
  }
}

export async function recordAgentFeedback(input: {
  interactionId: string;
  rating: "up" | "down";
  reason?: string;
  questionFallback?: string;
  answerFallback?: string;
}): Promise<{ ok: boolean; matched: boolean }> {
  try {
    const store = await readPrivateJson<StoredAgentLogs>(LOGS_PATH, EMPTY_STORE);
    const items = Array.isArray(store.items) ? [...store.items] : [];
    const idx = items.findIndex((i) => i.id === input.interactionId);
    const cleanReason = input.reason?.trim().slice(0, 160) || undefined;
    const now = new Date().toISOString();

    if (idx >= 0) {
      items[idx] = {
        ...items[idx],
        rating: input.rating,
        reason: cleanReason,
        ratedAt: now,
      };
    } else if (input.questionFallback) {
      items.unshift({
        id: input.interactionId,
        createdAt: now,
        question: input.questionFallback.slice(0, 400),
        answerSnippet: (input.answerFallback || "").slice(0, 420),
        locale: /[\u4e00-\u9fff]/.test(input.questionFallback) ? "zh" : "en",
        tier: "guest",
        webResearch: false,
        offTopic: false,
        usedFallback: false,
        latencyMs: 0,
        refCount: 0,
        webCount: 0,
        followUpCount: 0,
        refs: [],
        rating: input.rating,
        reason: cleanReason,
        ratedAt: now,
      });
    } else {
      return { ok: false, matched: false };
    }

    const ok = await writePrivateJson<StoredAgentLogs>(LOGS_PATH, {
      updatedAt: now,
      items: items.slice(0, MAX_LOGS),
    });
    return { ok, matched: idx >= 0 };
  } catch {
    return { ok: false, matched: false };
  }
}

export async function getAgentLogs(
  filter: "all" | "down" | "up" | "fallback" | "offtopic" = "all",
  limit = 50
) {
  const store = await readPrivateJson<StoredAgentLogs>(LOGS_PATH, EMPTY_STORE);
  const all = Array.isArray(store.items) ? store.items : [];

  const thumbsUp = all.filter((i) => i.rating === "up").length;
  const thumbsDown = all.filter((i) => i.rating === "down").length;
  const fallbackCount = all.filter((i) => i.usedFallback).length;
  const offTopicCount = all.filter((i) => i.offTopic).length;
  const avgLatencyMs =
    all.length > 0
      ? Math.round(all.reduce((s, i) => s + (i.latencyMs || 0), 0) / all.length)
      : 0;

  let filtered = all;
  if (filter === "down") filtered = all.filter((i) => i.rating === "down");
  else if (filter === "up") filtered = all.filter((i) => i.rating === "up");
  else if (filter === "fallback") filtered = all.filter((i) => i.usedFallback);
  else if (filter === "offtopic") filtered = all.filter((i) => i.offTopic);

  return {
    updatedAt: store.updatedAt || null,
    summary: {
      total: all.length,
      thumbsUp,
      thumbsDown,
      satisfactionRate:
        thumbsUp + thumbsDown > 0
          ? Math.round((thumbsUp / (thumbsUp + thumbsDown)) * 100)
          : null,
      fallbackCount,
      offTopicCount,
      avgLatencyMs,
    },
    items: filtered.slice(0, Math.min(Math.max(limit, 1), 200)),
  };
}
