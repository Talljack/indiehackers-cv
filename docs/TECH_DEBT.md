# Scale-Up Backlog & Tech Debt (`indiehackers.cv`)

Tracked items that are non-blocking at early traction and should be tackled once daily active traffic scales:

## 1. Persistent Daily AI Agent Quota (Upstash Redis / Supabase Table)
- **Current state**: `/api/ai/indie-agent` tracks guest (`2/day`) and free (`10/day`) daily usage in an in-memory `Map` (`dailyUsage`), which resets on Vercel Serverless cold starts or across concurrent lambda instances.
- **Trigger to upgrade**: When free/guest Agent traffic exceeds ~200 queries/day or abuse spikes appear in `/api/admin/agent-logs`.
- **Target fix**: Move `dailyUsage` counter to Upstash Redis (`INCR` + `EXPIRE 86400`) or a lightweight Supabase `agent_daily_usage(usage_key PRIMARY KEY, count INT)` RPC.

## 2. Dedicated Supabase Table for Agent Q&A Logs & Feedback
- **Current state**: `src/lib/agent-logs.ts` stores a rolling window of the latest 300 real-user interactions + 👍/👎 feedback in a private Supabase Storage JSON file (`app-state/agent-logs/interactions.json`).
- **Trigger to upgrade**: When real user Agent queries exceed ~100/day (to prevent concurrent read-modify-write overwrites on the single JSON object and keep >300 historical records).
- **Target fix**: Create `agent_interactions` table in Supabase (`id`, `created_at`, `question`, `answer_snippet`, `locale`, `tier`, `web_research`, `off_topic`, `used_fallback`, `latency_ms`, `refs`, `rating`, `reason`, `rated_at`) and swap `src/lib/agent-logs.ts` to insert/update rows directly.

## 3. Sentry Error & Performance Monitoring
- **Current state**: Planned by founder ("Sentry 后面我会接入，你先记一下").
- **Target fix**: Add `@sentry/nextjs` with DSN in Vercel Production Secrets to track client/server exceptions and API latency regressions.
