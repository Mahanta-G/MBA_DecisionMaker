-- Live community milestone stats + traffic counter.
-- Run this in the Supabase SQL editor.

create table if not exists public.site_stats (
  id integer primary key,
  total_visits bigint not null default 0,
  updated_at timestamptz not null default now()
);

insert into public.site_stats (id, total_visits)
values (1, 0)
on conflict (id) do nothing;

alter table public.site_stats enable row level security;

create or replace function public.get_site_stats()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_users bigint := 0;
  v_visits bigint := 0;
begin
  select count(*)::bigint into v_users from auth.users;
  select coalesce(total_visits, 0)::bigint
    into v_visits
    from public.site_stats
    where id = 1;
  return jsonb_build_object(
    'total_users', coalesce(v_users, 0),
    'total_visits', coalesce(v_visits, 0)
  );
end;
$$;

create or replace function public.increment_site_traffic()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_visits bigint := 0;
  v_users bigint := 0;
begin
  insert into public.site_stats (id, total_visits, updated_at)
  values (1, 1, now())
  on conflict (id) do update
    set total_visits = public.site_stats.total_visits + 1,
        updated_at = now()
  returning total_visits into v_visits;

  select count(*)::bigint into v_users from auth.users;

  return jsonb_build_object(
    'total_users', coalesce(v_users, 0),
    'total_visits', coalesce(v_visits, 0)
  );
end;
$$;

revoke all on function public.get_site_stats() from public;
revoke all on function public.increment_site_traffic() from public;
grant execute on function public.get_site_stats() to anon, authenticated;
grant execute on function public.increment_site_traffic() to anon, authenticated;
