-- 024_down.sql: rollback of 024_hardening_function_privileges
-- LOCAL / test databases only. Run in reverse order (024 -> 009) with psql. Not a migration.

alter default privileges for role postgres in schema public grant execute on functions to anon;
alter default privileges for role postgres in schema app_private grant execute on functions to public;
grant execute on function public.is_admin(), public.get_store_role(uuid), public.is_store_member(uuid),
  public.handle_new_user(), public.update_updated_at_column(), public.update_inventory_last_updated_column(),
  public.rls_auto_enable() to public, anon, authenticated, service_role;
