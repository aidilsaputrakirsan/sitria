-- Jalankan sekali di Supabase Dashboard → SQL Editor (setelah schema.sql).
-- Catatan pemakaian AI: dasar kuota harian chat & rekap biaya.
-- Hanya Edge Function "ai" (service_role) yang menulis/membaca; tidak ada policy untuk user.

create table if not exists public.ai_usage (
  id                bigint generated always as identity primary key,
  user_id           uuid        not null,
  email             text,
  feature           text        not null,          -- chat | insight_taxonomy | insight_classify | insight_narrative
  model             text,
  prompt_tokens     int         not null default 0,
  completion_tokens int         not null default 0,
  cost              numeric,
  created_at        timestamptz not null default now()
);

create index if not exists ai_usage_user_day on public.ai_usage (user_id, feature, created_at);

alter table public.ai_usage enable row level security;
