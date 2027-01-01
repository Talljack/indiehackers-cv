-- indiehackers.cv Supabase Schema (Postgres + RLS)
-- Run this inside your Supabase SQL Editor.

create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade unique,
  username text not null unique check (username ~ '^[a-z0-9][a-z0-9_-]{1,31}$'),
  name text not null,
  avatar_url text,
  location text default 'Remote',
  tagline_en text default '',
  tagline_zh text default '',
  bio_en text default '',
  bio_zh text default '',
  status text not null default 'building'
    check (status in ('building', 'open_to_work', 'open_to_acquire', 'seeking_cofounder', 'sponsor_me')),
  theme text not null default 'minimal'
    check (theme in ('minimal', 'terminal', 'paper')),
  is_curated boolean not null default false,
  is_claimed boolean not null default true,
  revenue_source text not null default 'public_reported'
    check (revenue_source in ('stripe_verified', 'lemonsqueezy_verified', 'polar_verified', 'paddle_verified', 'revenuecat_verified', 'creem_verified', 'public_reported')),
  total_mrr integer not null default 0,
  x_handle text,
  github_handle text,
  website text,
  github_contributions integer not null default 0,
  github_repos integer not null default 0,
  github_stars integer not null default 0,
  tech_stack text[] not null default '{}',
  milestones jsonb not null default '[]'::jsonb,
  telegram_chat_id text,
  weekly_digest_enabled boolean not null default false,
  plan text not null default 'free'
    check (plan in ('free', 'pro', 'lifetime')),
  pro_expires_at timestamptz,
  payment_provider text,
  payment_customer_id text,
  custom_domain text,
  hide_branding boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  tagline_en text default '',
  tagline_zh text default '',
  url text,
  icon text default '🚀',
  accent_color text default '#10B981',
  status text not null default 'active'
    check (status in ('active', 'acquired', 'graveyard')),
  mrr integer not null default 0,
  exit_price text,
  for_sale boolean not null default false,
  asking_price text,
  slug text,
  profit_margin integer,
  monthly_visitors integer,
  refund_rate numeric(5,2),
  new_subs_30d integer,
  revenue_history jsonb not null default '[]'::jsonb,
  handover_notes text,
  sale_verified boolean not null default false,
  featured_sale boolean not null default false,
  featured_until timestamptz,
  users_label text,
  launched_year integer default extract(year from now())::integer,
  tech_stack text[] not null default '{}',
  lesson_en text,
  lesson_zh text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_profiles_username on public.profiles (lower(username));
create index if not exists idx_profiles_mrr on public.profiles (total_mrr desc);
create index if not exists idx_products_profile_id on public.products (profile_id);

-- Products the maker keeps in the dashboard but hides from the public CV
alter table public.products add column if not exists hidden boolean not null default false;

-- Auto-update updated_at
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.products enable row level security;

create policy "Profiles are publicly readable"
  on public.profiles for select
  using (true);

create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = user_id);

create policy "Products are publicly readable"
  on public.products for select
  using (true);

create policy "Users can manage products for their own profile"
  on public.products for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = products.profile_id
        and p.user_id = auth.uid()
    )
  );

-- Lightweight Profile Analytics (Views & Outbound Clicks)
create table if not exists public.profile_events (
  id uuid primary key default gen_random_uuid(),
  profile_username text not null,
  event_type text not null
    check (event_type in ('view', 'product_click', 'share_click')),
  target_id text,
  target_label text,
  referrer text,
  created_at timestamptz not null default now()
);

create index if not exists idx_profile_events_username_created
  on public.profile_events (lower(profile_username), created_at desc);

alter table public.profile_events enable row level security;

create policy "Anyone can record profile analytics events"
  on public.profile_events for insert
  with check (true);

create policy "Profile analytics events are readable"
  on public.profile_events for select
  using (true);

-- Community Maker Nominations & Submissions
create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  maker_name text not null,
  username text not null,
  website text,
  x_handle text,
  github_handle text,
  mrr_estimate text,
  story_pitch text not null,
  submitted_by text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

alter table public.submissions enable row level security;

create policy "Anyone can submit a maker nomination"
  on public.submissions for insert
  with check (true);

-- Curated Profile Claim Verification Requests
create table if not exists public.claim_requests (
  id uuid primary key default gen_random_uuid(),
  username text not null,
  verification_token text not null,
  verification_method text not null
    check (verification_method in ('meta_tag', 'github_bio', 'x_bio')),
  target_url text,
  verified boolean not null default false,
  claimed_by_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  verified_at timestamptz
);

create index if not exists idx_claim_requests_username
  on public.claim_requests (lower(username));

alter table public.claim_requests enable row level security;

create policy "Anyone can create claim verification checks"
  on public.claim_requests for insert
  with check (true);

create policy "Claim verification checks are readable"
  on public.claim_requests for select
  using (true);

-- Direct Business Inquiries (Hire / Acquire / Sponsor / Collab)
create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  profile_username text not null,
  sender_name text not null,
  sender_email text not null,
  intent text not null
    check (intent in ('hire', 'acquire', 'sponsor', 'collab')),
  budget text,
  message text not null,
  product_name text,
  nda_accepted boolean not null default false,
  buyer_social text,
  funding_type text,
  status text not null default 'new'
    check (status in ('new', 'replied', 'archived')),
  created_at timestamptz not null default now()
);

create index if not exists idx_inquiries_username
  on public.inquiries (lower(profile_username), created_at desc);

alter table public.inquiries enable row level security;

create policy "Anyone can send a maker inquiry"
  on public.inquiries for insert
  with check (true);

create policy "Makers can read inquiries for their own profile"
  on public.inquiries for select
  using (
    exists (
      select 1 from public.profiles p
      where lower(p.username) = lower(inquiries.profile_username)
        and p.user_id = auth.uid()
    )
  );

create policy "Makers can update inquiries for their own profile"
  on public.inquiries for update
  using (
    exists (
      select 1 from public.profiles p
      where lower(p.username) = lower(inquiries.profile_username)
        and p.user_id = auth.uid()
    )
  );

-- Weekly Build-in-Public Auto-Digest History
create table if not exists public.weekly_digests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  profile_username text not null,
  week_label text not null,
  commits_count integer not null default 0,
  active_repos text[] not null default '{}',
  mrr_current integer not null default 0,
  mrr_delta integer not null default 0,
  verified_source text not null default 'public_reported',
  milestones_hit text[] not null default '{}',
  post_x text not null,
  post_v2ex text not null,
  post_jike text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_weekly_digests_user_created
  on public.weekly_digests (user_id, created_at desc);

alter table public.weekly_digests enable row level security;

create policy "Makers can read their own weekly digests"
  on public.weekly_digests for select
  using (auth.uid() = user_id);

create policy "Makers can insert their own weekly digests"
  on public.weekly_digests for insert
  with check (auth.uid() = user_id);

create policy "Makers can delete their own weekly digests"
  on public.weekly_digests for delete
  using (auth.uid() = user_id);

-- Monetization Orders (Pro / Lifetime / Sponsor Slots / Sale Boost / Launch Kit / DFY Submit)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  email text,
  profile_username text,
  provider text not null default 'stripe'
    check (provider in ('stripe', 'creem', 'lemonsqueezy', 'manual')),
  provider_session_id text unique,
  sku text not null
    check (sku in ('monthly', 'yearly', 'lifetime', 'sponsor_week', 'sponsor_month', 'sale_boost', 'launch_kit', 'dfy_submit')),
  amount_cents integer not null default 0,
  currency text not null default 'usd',
  status text not null default 'pending'
    check (status in ('pending', 'paid', 'refunded', 'canceled')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create index if not exists idx_orders_user_created
  on public.orders (user_id, created_at desc);
create index if not exists idx_orders_status
  on public.orders (status);

alter table public.orders enable row level security;

create policy "Users can read their own orders"
  on public.orders for select
  using (auth.uid() = user_id);

-- Self-Serve Featured Indie Sponsor Slots
create table if not exists public.sponsor_slots (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id) on delete set null,
  user_id uuid references auth.users(id) on delete set null,
  product_name text not null,
  tagline text not null,
  url text not null,
  icon text not null default '🚀',
  badge_text text not null default 'SPONSOR',
  contact_email text not null,
  slot_type text not null default 'weekly'
    check (slot_type in ('weekly', 'monthly')),
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null default (now() + interval '7 days'),
  status text not null default 'pending_payment'
    check (status in ('pending_payment', 'active', 'expired')),
  clicks integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_sponsor_slots_status_ends
  on public.sponsor_slots (status, ends_at desc);

alter table public.sponsor_slots enable row level security;

create policy "Active sponsor slots are publicly readable"
  on public.sponsor_slots for select
  using (status = 'active' or auth.uid() = user_id);

create policy "Anyone can draft a pending sponsor slot"
  on public.sponsor_slots for insert
  with check (status = 'pending_payment');

-- Launch Kit Directory Submission Tracker
create table if not exists public.launch_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_name text not null default 'My Product',
  directory_id text not null,
  status text not null default 'todo'
    check (status in ('todo', 'submitted', 'live', 'skipped')),
  live_url text,
  notes text,
  updated_at timestamptz not null default now(),
  unique (user_id, product_name, directory_id)
);

create index if not exists idx_launch_submissions_user
  on public.launch_submissions (user_id, product_name);

alter table public.launch_submissions enable row level security;

create policy "Users manage own launch submissions"
  on public.launch_submissions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- AI-Curated & Community-Published Indie Hacker Stories & Profitable Projects
create table if not exists public.curated_stories (
  id uuid primary key default gen_random_uuid(),
  created_by uuid references auth.users(id) on delete set null,
  slug text not null unique,
  maker_username text not null,
  maker_name text not null,
  maker_location text not null default 'Remote',
  x_handle text,
  website text,
  total_mrr integer not null default 0,
  category text not null default 'ship_fast'
    check (category in ('solo_millionaire', 'ai_pivot', 'ship_fast', 'seo_growth', 'micro_saas_exit')),
  read_time_minutes integer not null default 5,
  headline_en text not null,
  headline_zh text not null,
  summary_en text not null,
  summary_zh text not null,
  how_first_dollar_en text not null,
  how_first_dollar_zh text not null,
  featured_quote_en text not null default '',
  featured_quote_zh text not null default '',
  growth_playbook jsonb not null default '[]'::jsonb,
  beginner_takeaways jsonb not null default '[]'::jsonb,
  key_metrics jsonb not null default '[]'::jsonb,
  products jsonb not null default '[]'::jsonb,
  tech_stack text[] not null default '{}',
  promo_xhs text,
  promo_jike text,
  promo_x text,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_curated_stories_created
  on public.curated_stories (created_at desc);

alter table public.curated_stories enable row level security;

create policy "Published curated stories are publicly readable"
  on public.curated_stories for select
  using (published = true or auth.uid() = created_by);

-- Security hardening: prevent authenticated clients from self-upgrading plan, forging verified MRR, or squatting reserved handles via direct REST calls
create or replace function public.protect_profile_privileged_columns()
returns trigger as $$
declare
  jwt_role text := coalesce(current_setting('request.jwt.claim.role', true), '');
begin
  if jwt_role in ('authenticated', 'anon') then
    if lower(new.username) in (
      'admin','api','app','auth','about','account','blog','billing',
      'dashboard','docs','for-sale','help','icon','launch','login',
      'logout','me','new','opengraph-image','pricing','privacy','profile',
      'refund','robots','root','settings','signin','signup','sitemap',
      'sponsor','static','stories','submit','support','terms','www',
      'indiehackers','indiehackers-cv','official','team'
    ) then
      raise exception 'Reserved username cannot be claimed.';
    end if;

    if tg_op = 'INSERT' then
      new.plan := 'free';
      new.pro_expires_at := null;
      new.is_curated := false;
      new.is_claimed := true;
      new.payment_provider := null;
      new.payment_customer_id := null;
      if new.revenue_source is distinct from 'public_reported' then
        new.revenue_source := 'public_reported';
      end if;
    elsif tg_op = 'UPDATE' then
      new.plan := old.plan;
      new.pro_expires_at := old.pro_expires_at;
      new.is_curated := old.is_curated;
      new.is_claimed := old.is_claimed;
      new.payment_provider := old.payment_provider;
      new.payment_customer_id := old.payment_customer_id;
      -- Client cannot self-promote to *_verified; changing total_mrr from client resets to public_reported unless already public_reported
      if new.revenue_source is distinct from old.revenue_source and new.revenue_source <> 'public_reported' then
        new.revenue_source := old.revenue_source;
      end if;
      if old.revenue_source <> 'public_reported' and new.total_mrr is distinct from old.total_mrr and new.revenue_source <> 'public_reported' then
        new.total_mrr := old.total_mrr;
      end if;
    end if;
  end if;
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_protect_profile_privileged_columns on public.profiles;
create trigger trg_protect_profile_privileged_columns
  before insert or update on public.profiles
  for each row execute function public.protect_profile_privileged_columns();

-- Weekly Indie Case Study Newsletter Subscribers
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  source text not null default 'homepage',
  locale text not null default 'zh',
  created_at timestamptz not null default now()
);

alter table public.newsletter_subscribers enable row level security;

create policy "Anyone can subscribe to newsletter"
  on public.newsletter_subscribers for insert
  with check (true);

-- ============================================================
-- 10. Serverless Distributed Rate Limits (AI & Public Forms)
-- ============================================================
create table if not exists public.api_rate_limits (
  bucket_key text primary key,
  count integer not null default 1,
  expires_at timestamptz not null
);

alter table public.api_rate_limits enable row level security;

create or replace function public.increment_rate_limit(
  p_key text,
  p_window_seconds integer
)
returns table(current_count integer, reset_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_new_expiry timestamptz := v_now + make_interval(secs => greatest(10, p_window_seconds));
begin
  insert into public.api_rate_limits (bucket_key, count, expires_at)
  values (p_key, 1, v_new_expiry)
  on conflict (bucket_key) do update
    set count = case
          when public.api_rate_limits.expires_at <= v_now then 1
          else public.api_rate_limits.count + 1
        end,
        expires_at = case
          when public.api_rate_limits.expires_at <= v_now then v_new_expiry
          else public.api_rate_limits.expires_at
        end
  returning public.api_rate_limits.count, public.api_rate_limits.expires_at
  into current_count, reset_at;

  return next;
end;
$$;
