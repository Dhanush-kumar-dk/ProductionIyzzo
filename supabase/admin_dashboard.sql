-- Live data for the admin dashboard. Run once in the Supabase SQL editor AFTER
-- supabase/tracking_ids.sql; safe to re-run.
--
-- Adds:
--  1. Login history on public.tracking_ids (every signed-in user has a row there).
--  2. public.site_visits: real visitor / page-view counts, one row per visitor per day.
--  3. public.admin_dashboard_stats(): every dashboard number in one call.
-- Like the other tables, all of this is reachable only with the service role key
-- (i.e. through the admin API after the admin check), never from the browser keys.

-- 1. Login history ---------------------------------------------------------------

alter table public.tracking_ids add column if not exists last_login_at timestamptz;
alter table public.tracking_ids add column if not exists login_count   integer not null default 0;

update public.tracking_ids
   set last_login_at = coalesce(last_login_at, assigned_at),
       login_count   = greatest(login_count, 1)
 where assigned_uid is not null;

-- Same contract as before (returns the user's tracking ID, assigning one on first call),
-- now also recording the login. Calls within 30 minutes count as one login, because the
-- site checks on every page load of a signed-in visitor.
create or replace function public.assign_tracking_id(p_uid text, p_email text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tag text;
  v_email text := nullif(lower(trim(p_email)), '');
begin
  if p_uid is null or length(trim(p_uid)) = 0 then
    raise exception 'uid required';
  end if;

  update tracking_ids
     set assigned_email = coalesce(v_email, assigned_email),
         login_count    = login_count + case when last_login_at is null or last_login_at < now() - interval '30 minutes' then 1 else 0 end,
         last_login_at  = now()
   where assigned_uid = p_uid
  returning tracking_id into v_tag;
  if v_tag is not null then
    return v_tag;
  end if;

  -- skip locked: two users signing up at the same moment never get the same ID.
  begin
    update tracking_ids t
       set assigned_uid = p_uid, assigned_email = v_email, assigned_at = now(),
           last_login_at = now(), login_count = 1
     where t.serial_no = (
       select serial_no from tracking_ids
        where assigned_uid is null and not reserved
        order by serial_no
        limit 1
        for update skip locked
     )
    returning t.tracking_id into v_tag;
  exception when unique_violation then
    v_tag := null; -- a concurrent call for the same user won the race
  end;

  if v_tag is null then
    select tracking_id into v_tag from tracking_ids where assigned_uid = p_uid;
  end if;
  return v_tag; -- null only when the pool is empty
end;
$$;

revoke all on function public.assign_tracking_id(text, text) from public, anon, authenticated;
grant execute on function public.assign_tracking_id(text, text) to service_role;

-- 2. Visitors --------------------------------------------------------------------

create table if not exists public.site_visits (
  day         date        not null,
  visitor_id  text        not null,               -- random id kept in the visitor's browser
  views       integer     not null default 1,
  first_seen  timestamptz not null default now(),
  last_seen   timestamptz not null default now(),
  primary key (day, visitor_id),
  constraint visitor_id_format check (visitor_id ~ '^[A-Za-z0-9_-]{8,64}$')
);
create index if not exists site_visits_last_seen_idx on public.site_visits (last_seen desc);

alter table public.site_visits enable row level security;  -- no policies: closed to the browser keys
revoke all on public.site_visits from anon, authenticated;

-- Counts one page view. Days are India time, matching the audience.
create or replace function public.record_visit(p_visitor text)
returns void
language sql
security definer
set search_path = public
as $$
  insert into site_visits (day, visitor_id)
  values ((now() at time zone 'Asia/Kolkata')::date, p_visitor)
  on conflict (day, visitor_id)
  do update set views = site_visits.views + 1, last_seen = now();
$$;

revoke all on function public.record_visit(text) from public, anon, authenticated;
grant execute on function public.record_visit(text) to service_role;

-- 3. Dashboard numbers -------------------------------------------------------------

-- Orders store money as text; this reads "1,349.50" / "₹1349.5" / "" safely as numeric.
create or replace function public.yn_money(v text)
returns numeric
language sql
immutable
as $$
  select coalesce(nullif(regexp_replace(coalesce(v, ''), '[^0-9.\-]', '', 'g'), '')::numeric, 0);
$$;

create or replace function public.admin_dashboard_stats(p_days integer default 30)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with
  today as (select (now() at time zone 'Asia/Kolkata')::date as d),
  days as (
    select generate_series((select d from today) - (greatest(p_days, 1) - 1), (select d from today), interval '1 day')::date as day
  ),
  v as (
    select day, count(*) as visitors, coalesce(sum(views), 0) as views
      from site_visits
     where day >= (select min(day) from days)
     group by day
  ),
  l as (
    select (assigned_at at time zone 'Asia/Kolkata')::date as day, count(*) as signups
      from tracking_ids
     where assigned_at is not null
     group by 1
  ),
  o as (
    select (created_at at time zone 'Asia/Kolkata')::date as day,
           count(*) as orders,
           sum(yn_money("revenue")) as revenue,
           sum(yn_money("advertisingFee")) as fees
      from orders
     group by 1
  )
  select jsonb_build_object(
    'generated_at', now(),
    'users', jsonb_build_object(
      'total',          (select count(*) from tracking_ids where assigned_uid is not null),
      'new_today',      (select count(*) from tracking_ids where (assigned_at at time zone 'Asia/Kolkata')::date = (select d from today)),
      'active_today',   (select count(*) from tracking_ids where (last_login_at at time zone 'Asia/Kolkata')::date = (select d from today)),
      'ids_free',       (select count(*) from tracking_ids where assigned_uid is null and not reserved),
      'ids_total',      (select count(*) from tracking_ids where not reserved)
    ),
    'visitors', jsonb_build_object(
      'active_now',     (select count(distinct visitor_id) from site_visits where last_seen > now() - interval '5 minutes'),
      'today',          (select count(*) from site_visits where day = (select d from today)),
      'views_today',    (select coalesce(sum(views), 0) from site_visits where day = (select d from today)),
      'range_unique',   (select count(distinct visitor_id) from site_visits where day >= (select min(day) from days)),
      'range_views',    (select coalesce(sum(views), 0) from site_visits where day >= (select min(day) from days))
    ),
    'orders', jsonb_build_object(
      'count',          (select count(*) from orders),
      'revenue',        (select coalesce(sum(yn_money("revenue")), 0) from orders),
      'fees',           (select coalesce(sum(yn_money("advertisingFee")), 0) from orders),
      'items',          (select coalesce(sum(yn_money("itemsShipped")), 0) from orders),
      'month_revenue',  (select coalesce(sum(yn_money("revenue")), 0) from orders
                          where date_trunc('month', created_at at time zone 'Asia/Kolkata') = date_trunc('month', now() at time zone 'Asia/Kolkata')),
      'month_fees',     (select coalesce(sum(yn_money("advertisingFee")), 0) from orders
                          where date_trunc('month', created_at at time zone 'Asia/Kolkata') = date_trunc('month', now() at time zone 'Asia/Kolkata'))
    ),
    'alerts', jsonb_build_object(
      'active', (select count(*) from alert_notification_emails where status = 'active')
    ),
    'daily', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'day', days.day,
               'visitors', coalesce(v.visitors, 0),
               'views', coalesce(v.views, 0),
               'signups', coalesce(l.signups, 0),
               'orders', coalesce(o.orders, 0),
               'revenue', coalesce(o.revenue, 0),
               'fees', coalesce(o.fees, 0)
             ) order by days.day), '[]'::jsonb)
        from days
        left join v on v.day = days.day
        left join l on l.day = days.day
        left join o on o.day = days.day
    )
  );
$$;

revoke all on function public.admin_dashboard_stats(integer) from public, anon, authenticated;
grant execute on function public.admin_dashboard_stats(integer) to service_role;
