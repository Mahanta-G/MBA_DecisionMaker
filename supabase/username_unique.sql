-- Unique usernames stored on user profiles and availability RPC.
-- Run this in the Supabase SQL editor.

alter table public.user_profiles
  add column if not exists username text;

create unique index if not exists user_profiles_username_lower_unique
  on public.user_profiles (lower(btrim(username)))
  where username is not null and btrim(username) <> '';

create or replace function public.is_username_available(candidate_username text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select
    length(btrim(coalesce(candidate_username, ''))) > 0
    and not exists (
      select 1
      from public.user_profiles
      where lower(btrim(username)) = lower(btrim(candidate_username))
    );
$$;

revoke all on function public.is_username_available(text) from public;
grant execute on function public.is_username_available(text) to anon, authenticated;
