-- =====================================================================
-- Yearnit - category price-alert email subscribers (Supabase / Postgres)
-- Run once in Supabase -> SQL Editor. Safe to re-run.
--
-- Filled by the homepage "Price-drop alerts" form via POST /api/alert-subscribe.
-- Kept separate from public.leads (general newsletter) and public.price_alerts
-- (per-product target-price alerts).
-- One row per (email, category): a person can follow several categories.
-- =====================================================================

create table if not exists public.alert_notification_emails (
  id                 uuid        primary key default gen_random_uuid(),
  email              text        not null check (char_length(email) between 5 and 254),
  category           text        not null check (char_length(category) between 1 and 80),
  status             text        not null default 'active' check (status in ('active', 'unsubscribed')),
  unsubscribe_token  uuid        not null default gen_random_uuid(),
  source             text        not null default 'homepage',
  ip_hash            text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  last_notified_at   timestamptz,               -- set by your email sender after each alert
  unsubscribed_at    timestamptz,
  unique (email, category)
);

create index if not exists alert_notification_emails_active_idx
  on public.alert_notification_emails (category)
  where status = 'active';

create unique index if not exists alert_notification_emails_token_idx
  on public.alert_notification_emails (unsubscribe_token);

-- Keep updated_at current on every change.
create or replace function public.yearnit_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists alert_notification_emails_touch on public.alert_notification_emails;
create trigger alert_notification_emails_touch
  before update on public.alert_notification_emails
  for each row execute function public.yearnit_touch_updated_at();

-- Emails are private: RLS on and NO policies, so the public anon/publishable key
-- can neither read nor write this table. Only the server (service role key,
-- used by /api/alert-subscribe) can insert, and only you can read it in the dashboard.
alter table public.alert_notification_emails enable row level security;
revoke all on public.alert_notification_emails from anon, authenticated;
