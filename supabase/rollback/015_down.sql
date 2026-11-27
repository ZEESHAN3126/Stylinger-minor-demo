-- 015_down.sql: rollback of 015_m05_product_sizes
-- LOCAL / test databases only. Run in reverse order (024 -> 009) with psql. Not a migration.

drop function if exists public.merchant_archive_product(uuid);
drop function if exists public.merchant_update_size_stock(uuid, jsonb, boolean);
drop function if exists public.merchant_save_product(uuid, text, text, uuid, numeric, jsonb, text, text, text);
drop view if exists public.product_stock_totals;
drop trigger if exists tr_products_has_size on public.products;
drop function if exists public.effective_price(public.product_sizes);
drop table if exists public.product_sizes;
drop function if exists public.size_availability(int, int);
drop function if exists app_private.product_sizes_low_stock();
drop function if exists app_private.check_product_has_size();
drop function if exists app_private.product_sizes_guard();
