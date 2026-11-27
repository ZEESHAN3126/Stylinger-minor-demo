-- 022_down.sql: rollback of 022_m13_catalog_rpcs
-- LOCAL / test databases only. Run in reverse order (024 -> 009) with psql. Not a migration.

drop function if exists public.resolve_qr(text);
drop function if exists public.list_visible_stores(text);
drop function if exists public.catalog_product(uuid, text);
drop function if exists public.catalog_search(text, uuid, uuid, int, int);
drop function if exists app_private.catalog_row(uuid);
drop function if exists app_private.require_customer();
