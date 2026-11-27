-- 024_hardening_function_privileges.sql  (D-03 rest; exception E-5)
-- After 019/020 no policy references the legacy helpers any more, so their EXECUTE grants can go.
-- Every SECURITY DEFINER function in public/app_private has a pinned search_path (asserted below),
-- and no SECURITY DEFINER function is executable by anon.
-- Rollback: supabase/rollback/024_down.sql

revoke all on function public.is_admin() from public, anon, authenticated;
revoke all on function public.get_store_role(uuid) from public, anon, authenticated;
revoke all on function public.is_store_member(uuid) from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.update_updated_at_column() from public, anon, authenticated;
revoke all on function public.update_inventory_last_updated_column() from public, anon, authenticated;
revoke all on function public.rls_auto_enable() from public, anon, authenticated;

-- Functions created later by postgres in public must not be callable by anon by default.
alter default privileges for role postgres in schema public revoke execute on functions from anon;
alter default privileges for role postgres in schema app_private revoke execute on functions from public;

-- Assertions (fail the migration if hardening regressed).
do $$
declare bad text;
begin
  select string_agg(n.nspname || '.' || p.proname, ', ') into bad
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname in ('public', 'app_private') and p.prosecdef
     and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%');
  if bad is not null then raise exception 'SECURITY DEFINER without search_path: %', bad; end if;

  select string_agg(n.nspname || '.' || p.proname, ', ') into bad
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname in ('public', 'app_private') and p.prosecdef
     and has_function_privilege('anon', p.oid, 'EXECUTE');
  if bad is not null then raise exception 'SECURITY DEFINER executable by anon: %', bad; end if;
end $$;
