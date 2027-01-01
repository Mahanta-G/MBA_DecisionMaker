-- CAT Helper security hardening
-- Run this once in the Supabase SQL Editor as the postgres role.
-- It locks down the exposed tables and RPC functions without changing catalog data.

begin;

-- 1. Remove every existing policy on application tables so old permissive
--    policies cannot OR with the new rules below.
do $$
declare
  pol record;
begin
  for pol in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in (
        'user_profiles',
        'site_stats',
        'site_visitors',
        'donations',
        'community_submissions',
        'community_messages',
        'institutes',
        'academic_slabs',
        'pi_weightage',
        'cs_weightage',
        'diversity_points',
        'sectional_cutoffs',
        'pi_cutoffs',
        'cs_cutoffs',
        'interview_questions'
      )
  loop
    execute format(
      'drop policy %I on %I.%I',
      pol.policyname,
      pol.schemaname,
      pol.tablename
    );
  end loop;
end $$;

-- 2. Enable row level security everywhere in the application schema.
alter table public.user_profiles enable row level security;
alter table public.site_stats enable row level security;
alter table public.site_visitors enable row level security;
alter table public.donations enable row level security;
alter table public.community_submissions enable row level security;
alter table public.community_messages enable row level security;
alter table public.institutes enable row level security;
alter table public.academic_slabs enable row level security;
alter table public.pi_weightage enable row level security;
alter table public.cs_weightage enable row level security;
alter table public.diversity_points enable row level security;
alter table public.sectional_cutoffs enable row level security;
alter table public.pi_cutoffs enable row level security;
alter table public.cs_cutoffs enable row level security;
alter table public.interview_questions enable row level security;

-- 3. Start from deny-all for client roles, then grant only what each feature needs.
revoke all on table
  public.user_profiles,
  public.site_stats,
  public.site_visitors,
  public.donations,
  public.community_submissions,
  public.community_messages,
  public.institutes,
  public.academic_slabs,
  public.pi_weightage,
  public.cs_weightage,
  public.diversity_points,
  public.sectional_cutoffs,
  public.pi_cutoffs,
  public.cs_cutoffs,
  public.interview_questions
from PUBLIC, anon, authenticated;

revoke all on all sequences in schema public from PUBLIC, anon;
grant usage, select on all sequences in schema public to authenticated;

-- Service-role clients (API routes and auth callback) bypass RLS and keep full access.
grant all on table
  public.user_profiles,
  public.site_stats,
  public.site_visitors,
  public.donations,
  public.community_submissions,
  public.community_messages,
  public.institutes,
  public.academic_slabs,
  public.pi_weightage,
  public.cs_weightage,
  public.diversity_points,
  public.sectional_cutoffs,
  public.pi_cutoffs,
  public.cs_cutoffs,
  public.interview_questions
to service_role;
grant usage, select on all sequences in schema public to service_role;

-- 4. Public catalog data: readable by anyone, writable only by service_role.
grant select on table
  public.institutes,
  public.academic_slabs,
  public.pi_weightage,
  public.cs_weightage,
  public.diversity_points,
  public.sectional_cutoffs,
  public.pi_cutoffs,
  public.cs_cutoffs,
  public.interview_questions
to anon, authenticated;

create policy "Public read catalog institutes"
  on public.institutes for select to anon, authenticated using (true);
create policy "Public read catalog academic slabs"
  on public.academic_slabs for select to anon, authenticated using (true);
create policy "Public read catalog PI weightage"
  on public.pi_weightage for select to anon, authenticated using (true);
create policy "Public read catalog CS weightage"
  on public.cs_weightage for select to anon, authenticated using (true);
create policy "Public read catalog diversity points"
  on public.diversity_points for select to anon, authenticated using (true);
create policy "Public read catalog sectional cutoffs"
  on public.sectional_cutoffs for select to anon, authenticated using (true);
create policy "Public read catalog PI cutoffs"
  on public.pi_cutoffs for select to anon, authenticated using (true);
create policy "Public read catalog CS cutoffs"
  on public.cs_cutoffs for select to anon, authenticated using (true);
create policy "Public read catalog interview questions"
  on public.interview_questions for select to anon, authenticated using (true);

-- 5. Profiles are private to their signed-in owner.
grant select, insert, update on public.user_profiles to authenticated;

create policy "Users can read their own profile"
  on public.user_profiles for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert their own profile"
  on public.user_profiles for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own profile"
  on public.user_profiles for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 6. Public leaderboard projections only (no email, user id, or private rows).
grant select (
  id,
  donor_name,
  message,
  amount,
  show_on_website,
  submitted_at
) on public.donations to anon, authenticated;

create policy "Public read published donations"
  on public.donations for select to anon, authenticated
  using (show_on_website = true);

grant select (
  institute_id,
  institute_name,
  category,
  data_year,
  fees,
  intake,
  intake_diversity,
  placement_percentage_2022,
  avg_stipend_2022,
  median_stipend_2022,
  placement_percentage_2023,
  avg_stipend_2023,
  median_stipend_2023,
  placement_percentage_2024,
  avg_stipend_2024,
  median_stipend_2024,
  placement_percentage_2025,
  avg_stipend_2025,
  median_stipend_2025,
  cat_cutoff_percentile,
  composite_cutoff,
  weightage_notes,
  slab_notes,
  diversity_notes,
  interview_questions,
  notes,
  extra_details,
  source,
  review_flag,
  status,
  created_at,
  updated_at,
  username,
  display_name
) on public.community_submissions to anon, authenticated;

create policy "Public read approved community submissions"
  on public.community_submissions for select to anon, authenticated
  using (status = 'approved' and review_flag = true);

grant select (
  id,
  username,
  display_name,
  message,
  show_on_website,
  created_at
) on public.community_messages to anon, authenticated;

create policy "Public read published community messages"
  on public.community_messages for select to anon, authenticated
  using (show_on_website = true);

-- Community submissions and messages are written only by the server API route
-- using the service role, which validates input, checks the signed-in user,
-- derives the username server-side, and rate limits requests.

-- 7. Private analytics tables have no client access at all.
--    (site_stats and site_visitors are handled by service-role RPCs only.)

-- 8. Lock down executable RPCs.
do $$
declare
  fn record;
begin
  for fn in
    select p.oid::regprocedure as signature
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in (
        'increment_site_traffic',
        'increment_predictor_usage',
        'get_site_stats',
        'rls_auto_enable'
      )
  loop
    execute format(
      'revoke all on function %s from PUBLIC, anon, authenticated',
      fn.signature
    );
    execute format(
      'grant execute on function %s to service_role',
      fn.signature
    );
  end loop;
end $$;

-- Username availability is needed before signup, so anon/authenticated keep
-- access to this narrow SECURITY DEFINER lookup only.
create or replace function public.is_username_available(candidate_username text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
    select 1
    from public.user_profiles
    where lower(btrim(username)) = lower(btrim(candidate_username))
  );
$$;

revoke all on function public.is_username_available(text)
  from PUBLIC, anon, authenticated;
grant execute on function public.is_username_available(text)
  to anon, authenticated, service_role;

-- 9. Defense-in-depth constraints for server-validated community content.
--    NOT VALID keeps any pre-existing rows untouched while enforcing all new writes.
alter table public.community_submissions
  drop constraint if exists community_submissions_source_check;
alter table public.community_submissions
  add constraint community_submissions_source_check
  check (
    source is null
    or (
      char_length(source) <= 1000
      and source ~* '^https?://[^[:space:]]+$'
    )
  ) not valid;

alter table public.community_submissions
  drop constraint if exists community_submissions_text_lengths_check;
alter table public.community_submissions
  add constraint community_submissions_text_lengths_check
  check (
    (display_name is null or char_length(display_name) <= 60)
    and (username is null or char_length(username) <= 60)
    and (institute_name is null or char_length(institute_name) <= 160)
    and (notes is null or char_length(notes) <= 5000)
    and (weightage_notes is null or char_length(weightage_notes) <= 5000)
    and (slab_notes is null or char_length(slab_notes) <= 5000)
    and (diversity_notes is null or char_length(diversity_notes) <= 5000)
    and (interview_questions is null or char_length(interview_questions) <= 5000)
  ) not valid;

alter table public.community_messages
  drop constraint if exists community_messages_text_lengths_check;
alter table public.community_messages
  add constraint community_messages_text_lengths_check
  check (
    (message is null or char_length(message) between 1 and 2000)
    and (display_name is null or char_length(display_name) <= 60)
    and (username is null or char_length(username) <= 60)
  ) not valid;

-- 10. Safer defaults for future objects created by the postgres role.
alter default privileges in schema public
  revoke all on tables from anon, authenticated;
alter default privileges in schema public
  revoke all on sequences from anon, authenticated;
alter default privileges in schema public
  revoke all on functions from anon, authenticated;
alter default privileges in schema public
  revoke execute on functions from PUBLIC;

commit;
