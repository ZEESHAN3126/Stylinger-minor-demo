-- 010_down.sql: rollback of 010_m01_app_private_helpers
-- LOCAL / test databases only. Run in reverse order (024 -> 009) with psql. Not a migration.

alter function public.is_admin() reset search_path;
alter function public.get_store_role(uuid) reset search_path;
alter function public.is_store_member(uuid) reset search_path;
alter function public.update_updated_at_column() reset search_path;
alter function public.update_inventory_last_updated_column() reset search_path;
drop schema if exists app_private cascade;
