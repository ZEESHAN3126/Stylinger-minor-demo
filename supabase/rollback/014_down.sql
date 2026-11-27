-- 014_down.sql: rollback of 014_m04_products
-- LOCAL / test databases only. Run in reverse order (024 -> 009) with psql. Not a migration.

drop trigger if exists tr_products_guard on public.products;
drop function if exists app_private.products_guard();
drop index if exists public.ix_products_store_status;
drop index if exists public.ix_products_name_trgm;
drop index if exists public.ix_products_sku_trgm;
alter table public.products drop constraint if exists ck_products_price_pos,
  drop constraint if exists ck_products_archived, drop constraint if exists ck_products_mandatory,
  drop constraint if exists ux_products_store_sku;
alter table public.products add constraint products_sku_key unique (sku);   -- fails if SKUs repeat across stores
alter table public.products alter column category_id drop not null;
alter table public.products drop column if exists store_id, drop column if exists status,
  drop column if exists archived_at, drop column if exists image_ref;
drop type if exists public.product_status;
drop extension if exists pg_trgm;   -- E-4
