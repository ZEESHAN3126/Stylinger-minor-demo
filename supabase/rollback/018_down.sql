-- 018_down.sql: rollback of 018_m08_orders
-- LOCAL / test databases only. Run in reverse order (024 -> 009) with psql. Not a migration.

drop trigger if exists tr_orders_status_notify on public.orders;
drop trigger if exists tr_orders_write_guard on public.orders;
drop trigger if exists tr_order_items_write_guard on public.order_items;
drop trigger if exists tr_order_items_snapshot on public.order_items;
drop function if exists app_private.orders_status_notify();
drop function if exists app_private.orders_write_guard();
drop function if exists app_private.order_items_snapshot();
alter table public.order_items drop constraint if exists order_items_product_id_fkey;
alter table public.order_items add constraint order_items_product_id_fkey
  foreign key (product_id) references public.products (id) on delete restrict;
alter table public.order_items alter column product_id set not null;   -- fails if purged lines exist (by design)
alter table public.order_items drop column if exists product_name, drop column if exists sku,
  drop column if exists size, drop column if exists unit_price;
drop index if exists public.ix_orders_customer_created;
drop index if exists public.ix_orders_store_created;
alter table public.orders drop column if exists srs_status;
drop type if exists public.srs_order_status;
