-- 018_m08_orders.sql  (plan M-08; D-11, D-12; exception E-2)
-- Read-only orders with SRS statuses (FR-070..076, FR-132..138) and write-once order-line snapshots (FR-176).
-- Orders arrive only from the order data source = service-role import (assumption G-10).
-- ORDER_STATUS notifications go to the customer (assumption G-17). Quantity kept as is (G-11).
-- E-2 only relaxes the FK; no order data is rewritten.
-- Rollback: supabase/rollback/018_down.sql

do $$ begin
  create type public.srs_order_status as enum ('PLACED', 'CONFIRMED', 'DISPATCHED', 'DELIVERED', 'CANCELLED');
exception when duplicate_object then null; end $$;

alter table public.orders add column if not exists srs_status public.srs_order_status not null default 'PLACED';
create index if not exists ix_orders_customer_created on public.orders (customer_id, created_at desc);
create index if not exists ix_orders_store_created on public.orders (store_id, created_at desc);

alter table public.order_items
  add column if not exists product_name text,
  add column if not exists sku text,
  add column if not exists size text,
  add column if not exists unit_price numeric(12,2);

-- E-2: product purge (FR-104) must never block or touch order lines.
alter table public.order_items alter column product_id drop not null;
alter table public.order_items drop constraint if exists order_items_product_id_fkey;
alter table public.order_items add constraint order_items_product_id_fkey
  foreign key (product_id) references public.products (id) on delete set null;

-- Fill the snapshot from the product when the source omits it; then freeze it.
create or replace function app_private.order_items_snapshot()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare p record;
begin
  if tg_op = 'INSERT' then
    if new.product_id is not null and (new.product_name is null or new.sku is null or new.unit_price is null) then
      select pr.name, pr.sku, pr.price into p from public.products pr where pr.id = new.product_id;
      if found then
        new.product_name := coalesce(new.product_name, p.name);
        new.sku := coalesce(new.sku, p.sku);
        new.unit_price := coalesce(new.unit_price, p.price);
      end if;
    end if;
    new.unit_price := coalesce(new.unit_price, new.price);
    return new;
  end if;
  -- UPDATE: snapshot is write-once (only the FK may be nulled by the purge).
  if new.product_name is distinct from old.product_name or new.sku is distinct from old.sku
     or new.size is distinct from old.size or new.unit_price is distinct from old.unit_price
     or new.price is distinct from old.price or new.quantity is distinct from old.quantity
     or new.order_id is distinct from old.order_id
     or (new.product_id is distinct from old.product_id and new.product_id is not null) then
    raise exception 'order lines are immutable once recorded' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function app_private.order_items_snapshot() from public, anon, authenticated;
drop trigger if exists tr_order_items_snapshot on public.order_items;
create trigger tr_order_items_snapshot before insert or update on public.order_items
  for each row execute function app_private.order_items_snapshot();

-- Orders and lines can only be written by trusted code (import with the service role).
create or replace function app_private.orders_write_guard()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if not app_private.is_trusted() then perform app_private.deny('orders are read-only'); end if;
  return coalesce(new, old);
end $$;
revoke all on function app_private.orders_write_guard() from public, anon;
grant execute on function app_private.orders_write_guard() to authenticated, service_role;
drop trigger if exists tr_orders_write_guard on public.orders;
create trigger tr_orders_write_guard before insert or update or delete on public.orders
  for each row execute function app_private.orders_write_guard();
drop trigger if exists tr_order_items_write_guard on public.order_items;
create trigger tr_order_items_write_guard before insert or update or delete on public.order_items
  for each row execute function app_private.orders_write_guard();

-- ORDER_STATUS notification on a status change (FR-084).
create or replace function app_private.orders_status_notify()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.srs_status is distinct from old.srs_status then
    perform app_private.notify(new.customer_id, 'ORDER_STATUS', 'Order ' || new.invoice_number || ' updated',
      'Your order ' || new.invoice_number || ' is now ' || new.srs_status::text || '.');
  end if;
  return new;
end $$;
revoke all on function app_private.orders_status_notify() from public, anon, authenticated;
drop trigger if exists tr_orders_status_notify on public.orders;
create trigger tr_orders_status_notify after update of srs_status on public.orders
  for each row execute function app_private.orders_status_notify();
