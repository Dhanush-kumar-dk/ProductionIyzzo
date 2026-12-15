-- DPDP consent records for yearnit.in.
-- Run once in the Supabase SQL editor. Safe to re-run.
--
-- Append-only log: every time a user agrees (sign-up, the post-sign-in prompt, or a change in
-- Profile -> Notifications) a new row is added. The newest row per uid is their current choice;
-- older rows are the proof the DPDP Act asks the Data Fiduciary to keep (s.6(10)).
-- Only the server (service role) can read or write it.

create table if not exists public.consent_records (
  id             bigserial primary key,
  uid            text        not null,                 -- Firebase user id
  email          text,
  age_confirmed  boolean     not null,                 -- "I am 18 or older"
  marketing      boolean     not null default false,   -- deal & offer emails (separate, optional)
  notice_version text        not null,                 -- privacy notice version agreed to
  source         text        not null default 'signup' check (source in ('signup', 'prompt', 'settings')),
  ip_hash        text,                                 -- sha256(ip + salt), never the raw IP
  user_agent     text,
  created_at     timestamptz not null default now()
);

create index if not exists consent_records_uid_idx on public.consent_records (uid, created_at desc);

alter table public.consent_records enable row level security;
revoke all on public.consent_records from anon, authenticated;
revoke all on sequence public.consent_records_id_seq from anon, authenticated;

-- Proof of consent must not be edited after the fact: the server may only add rows.
revoke update on public.consent_records from service_role;

-- Current choice per user (handy for exports and mailing lists).
create or replace view public.current_consents
with (security_invoker = true) as
select distinct on (uid) uid, email, age_confirmed, marketing, notice_version, source, created_at
from public.consent_records
order by uid, created_at desc;

revoke all on public.current_consents from anon, authenticated;
