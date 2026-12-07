-- =====================================================================
-- Yearnit - exact price history + price-drop alerts (Supabase / Postgres)
-- Run once in Supabase -> SQL Editor.
--
-- ASSUMPTIONS (edit these lines if your schema differs):
--   * Your catalog table is  public.products
--   * It has columns  id  (any type),  price  and  mrp  (text like "₹1,299" or numeric)
-- How it works: every time a product's price changes (admin edit, PA-API sync,
-- import script...), a trigger writes one row to price_history with the exact
-- price and timestamp. The chart is drawn only from these real rows.
-- =====================================================================

-- Ensure optional mrp column exists on public.products so trigger/backfill succeed
alter table public.products add column if not exists mrp text;

-- 1. Parse "₹1,299.00" / "1299" / 1299 -> 1299.00  (NULL if nothing usable)
create or replace function public.yearnit_parse_price(raw text)
returns numeric
language sql
immutable
as $$
  select nullif(regexp_replace(coalesce(raw, ''), '[^0-9.]', '', 'g'), '')::numeric
$$;

-- 2. History table: one row per observed price change
create table if not exists public.price_history (
  id           bigint generated always as identity primary key,
  product_id   text        not null,
  price        numeric(12,2) not null check (price > 0),
  mrp          numeric(12,2),
  captured_at  timestamptz not null default now(),
  source       text        not null default 'catalog'
);
create index if not exists price_history_product_time_idx
  on public.price_history (product_id, captured_at);

-- 3. Alerts table (contact details are never readable by the public)
create table if not exists public.price_alerts (
  id               uuid primary key default gen_random_uuid(),
  product_id       text          not null,
  target_price     numeric(12,2) not null check (target_price > 0),
  contact          text          not null check (char_length(contact) between 5 and 120),
  created_at       timestamptz   not null default now(),
  triggered_at     timestamptz,
  triggered_price  numeric(12,2),
  notified_at      timestamptz,             -- set by your sender (WATI / email) after sending
  cancelled_at     timestamptz,
  unique (product_id, contact)
);
create index if not exists price_alerts_open_idx
  on public.price_alerts (product_id, target_price)
  where triggered_at is null and cancelled_at is null;

-- 4. Trigger: log a history row whenever a product's price actually changes
create or replace function public.yearnit_log_price_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_price numeric := public.yearnit_parse_price(new.price::text);
  new_mrp   numeric := public.yearnit_parse_price(new.mrp::text);
  last_price numeric;
begin
  if new_price is null or new_price <= 0 then
    return new;
  end if;

  select ph.price into last_price
  from public.price_history ph
  where ph.product_id = new.id::text
  order by ph.captured_at desc
  limit 1;

  -- Only record real changes (re-saving the same price adds nothing)
  if last_price is distinct from new_price then
    insert into public.price_history (product_id, price, mrp)
    values (new.id::text, new_price, new_mrp);
  end if;
  return new;
end;
$$;

drop trigger if exists products_price_history on public.products;
create trigger products_price_history
after insert or update of price, mrp on public.products
for each row execute function public.yearnit_log_price_change();

-- 5. Trigger: when a new price hits an alert's target, mark the alert as triggered
create or replace function public.yearnit_mark_triggered_alerts()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.price_alerts a
     set triggered_at = now(), triggered_price = new.price
   where a.product_id = new.product_id
     and a.triggered_at is null
     and a.cancelled_at is null
     and new.price <= a.target_price;
  return new;
end;
$$;

drop trigger if exists price_history_alerts on public.price_history;
create trigger price_history_alerts
after insert on public.price_history
for each row execute function public.yearnit_mark_triggered_alerts();

-- 6. Public functions used by the website (validate input, hide other people's contacts)
create or replace function public.create_price_alert(p_product_id text, p_target numeric, p_contact text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_contact text := lower(trim(p_contact));
  v_id uuid;
begin
  if p_target is null or p_target <= 0 or p_target > 10000000 then
    raise exception 'Invalid target price';
  end if;
  if v_contact !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'                        -- email
     and regexp_replace(v_contact, '[^0-9]', '', 'g') !~ '^(91)?[6-9][0-9]{9}$' then  -- Indian mobile
    raise exception 'Enter a valid email or Indian mobile number';
  end if;
  -- Store phones in one format (+919876543210) so the same number can't be saved twice
  if v_contact !~ '@' then
    v_contact := '+91' || right(regexp_replace(v_contact, '[^0-9]', '', 'g'), 10);
  end if;

  insert into public.price_alerts (product_id, target_price, contact)
  values (p_product_id, p_target, v_contact)
  on conflict (product_id, contact) do update
     set target_price = excluded.target_price,
         created_at = now(), triggered_at = null, triggered_price = null,
         notified_at = null, cancelled_at = null
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.cancel_price_alert(p_alert_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.price_alerts set cancelled_at = now()
  where id = p_alert_id and cancelled_at is null;
$$;

-- 7. Row Level Security
alter table public.price_history enable row level security;
alter table public.price_alerts  enable row level security;

drop policy if exists "price history is public" on public.price_history;
create policy "price history is public" on public.price_history
  for select using (true);
-- No insert/update/delete policies: only the trigger (security definer) can write.
-- No policies on price_alerts: the public can only use the two functions above.

grant select on public.price_history to anon, authenticated;
grant execute on function public.create_price_alert(text, numeric, text) to anon, authenticated;
grant execute on function public.cancel_price_alert(uuid) to anon, authenticated;

-- 8. Start tracking today: record the current price of every product once
insert into public.price_history (product_id, price, mrp, source)
select p.id::text, public.yearnit_parse_price(p.price::text), public.yearnit_parse_price(p.mrp::text), 'backfill'
from public.products p
where public.yearnit_parse_price(p.price::text) > 0
  and not exists (select 1 from public.price_history h where h.product_id = p.id::text);

-- Your notification sender (cron / backend / WATI) should pick up:
--   select * from public.price_alerts
--   where triggered_at is not null and notified_at is null and cancelled_at is null;
-- send the message, then set notified_at = now().
