# indiehackers.cv

The Proof-of-Work Bento CV for Indie Hackers + Curated Founder Playbooks (Bilingual EN / 中文).

## Features
- **Vanity Short Links (`/[username]`)**: Crisp 12-column Bento CV with Minimal Light, Warm Paper, and Terminal Dark themes.
- **Verified MRR & GitHub Stats**:
  - `POST /api/verify/stripe`: Read-only Stripe Restricted Key (`rk_live_...`) active subscription MRR verification.
  - `GET /api/verify/github`: Live GitHub repo, star, and shipping activity sync.
- **Dynamic 1200×630 X / OG Share Card (`/api/og/[username]`)**: Built with `next/og` `ImageResponse` for instant Build-in-Public sharing.
- **Founder Stories & Playbooks (`/stories` & `/stories/[slug]`)**: Curated breakdowns of top solo founders (Pieter Levels, Marc Lou, Danny Postma, Tony Dinh, Damon Chen, Jon Yongfook, John Rush, Marko Saric, AJ) tailored for beginners.
- **Bilingual (EN / 中文)**: Instant locale toggle while keeping vanity URLs clean (`indiehackers.cv/levelsio`).

## Quick Start

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). Everything works immediately in local preview mode (curated profiles + browser-saved Maker Studio).

## Enable Supabase Cloud Auth & Postgres
1. Create a Supabase project and run [`supabase/schema.sql`](./supabase/schema.sql) in the SQL Editor.
2. Enable GitHub OAuth under **Authentication → Providers → GitHub**.
3. Copy `.env.example` to `.env.local` and fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
