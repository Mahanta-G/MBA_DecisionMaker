-- Run this after security-hardening.sql to confirm the lock-down.
-- Every row in the first query should show rls_enabled = true.

select
  c.relname as table_name,
  c.relrowsecurity as rls_enabled,
  c.relforcerowsecurity as forced
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind = 'r'
  and c.relname in (
    'user_profiles', 'site_stats', 'site_visitors', 'donations',
    'community_submissions', 'community_messages',
    'institutes', 'academic_slabs', 'pi_weightage', 'cs_weightage',
    'diversity_points', 'sectional_cutoffs', 'pi_cutoffs', 'cs_cutoffs',
    'interview_questions'
  )
order by c.relname;

-- Policies currently installed on application tables.
select tablename, policyname, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename in (
    'user_profiles', 'site_stats', 'site_visitors', 'donations',
    'community_submissions', 'community_messages',
    'institutes', 'academic_slabs', 'pi_weightage', 'cs_weightage',
    'diversity_points', 'sectional_cutoffs', 'pi_cutoffs', 'cs_cutoffs',
    'interview_questions'
  )
order by tablename, policyname;

-- Expected: anon/auth false for private tables and PII columns, true only for
-- public catalog / approved community projections.
select
  'user_profiles' as object,
  has_table_privilege('anon', 'public.user_profiles', 'select') as anon_select,
  has_table_privilege('authenticated', 'public.user_profiles', 'select') as auth_select,
  has_table_privilege('anon', 'public.user_profiles', 'insert') as anon_insert,
  has_table_privilege('authenticated', 'public.user_profiles', 'insert') as auth_insert,
  has_table_privilege('anon', 'public.user_profiles', 'update') as anon_update,
  has_table_privilege('authenticated', 'public.user_profiles', 'update') as auth_update,
  has_table_privilege('anon', 'public.user_profiles', 'delete') as anon_delete;

select
  'site_stats' as object,
  has_table_privilege('anon', 'public.site_stats', 'select') as anon_select,
  has_table_privilege('anon', 'public.site_stats', 'update') as anon_update,
  has_table_privilege('authenticated', 'public.site_stats', 'delete') as auth_delete,
  has_table_privilege('anon', 'public.site_visitors', 'select') as anon_visitors_select;

select
  'community_submissions' as object,
  has_column_privilege('anon', 'public.community_submissions', 'submitter_email', 'select') as anon_email_select,
  has_column_privilege('anon', 'public.community_submissions', 'user_id', 'select') as anon_user_id_select,
  has_column_privilege('anon', 'public.community_submissions', 'institute_name', 'select') as anon_content_select,
  has_table_privilege('anon', 'public.community_submissions', 'insert') as anon_insert,
  has_table_privilege('authenticated', 'public.community_submissions', 'insert') as auth_insert,
  has_column_privilege('anon', 'public.community_messages', 'message', 'select') as anon_message_select,
  has_column_privilege('anon', 'public.community_messages', 'user_id', 'select') as anon_message_user_select,
  has_table_privilege('authenticated', 'public.community_messages', 'insert') as auth_message_insert;

select
  'catalog_writes' as check_name,
  has_table_privilege('anon', 'public.institutes', 'insert') as anon_insert_institutes,
  has_table_privilege('anon', 'public.institutes', 'update') as anon_update_institutes,
  has_table_privilege('anon', 'public.institutes', 'delete') as anon_delete_institutes,
  has_table_privilege('authenticated', 'public.pi_weightage', 'update') as auth_update_weightage,
  has_table_privilege('anon', 'public.interview_questions', 'delete') as anon_delete_interview;

select
  p.proname,
  has_function_privilege('anon', p.oid, 'execute') as anon_execute,
  has_function_privilege('authenticated', p.oid, 'execute') as auth_execute,
  has_function_privilege('service_role', p.oid, 'execute') as service_execute
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in (
    'increment_site_traffic',
    'increment_predictor_usage',
    'get_site_stats',
    'rls_auto_enable',
    'is_username_available'
  )
order by p.proname;
