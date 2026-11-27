-- 014_m04_products.sql  (plan M-04; D-07, D-18 part; exceptions E-1, E-4)
-- Store-owned products, per-store SKU uniqueness (BR-007, FR-106), price > 0 (FR-112),
-- ACTIVE/ARCHIVED with archived_at (FR-104). Fails safely if legacy product rows exist.
-- products.price is the SDD base_price (numeric(12,2) covers decimal(10,2)).
-- Note: numeric(12,2) rounds extra decimals on assignment, so ">2 dp is rejected" is enforced
-- by the write RPCs (015, app_private.assert_money) which take unconstrained numeric input.
-- Rollback: supabase/rollback/014_down.sql

create extension if not exists pg_trgm with schema extensions;   -- E-4 (name search, FR-051)

do $$ begin
  create type public.product_status as enum ('ACTIVE', 'ARCHIVED');
exception when duplicate_object then null; end $$;

alter table public.products
  add column if not exists store_id uuid not null references public.stores (id) on delete cascade,
  add column if not exists status public.product_status not null default 'ACTIVE',
  add column if not exists archived_at timestamptz,
  add column if not exists image_ref text;

alter table public.products alter column category_id set not null;   -- category is mandatory (Table 7.1)

-- E-1: SKU unique within a store, not globally.
alter table public.products drop constraint if exists products_sku_key;
do $$ begin
  alter table public.products add constraint ux_products_store_sku unique (store_id, sku);
exception when duplicate_object or duplicate_table then null; end $$;

do $$ begin
  alter table public.products add constraint ck_products_price_pos check (price > 0);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.products add constraint ck_products_archived check ((status = 'ARCHIVED') = (archived_at is not null));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.products add constraint ck_products_mandatory check (length(btrim(name)) > 0 and length(btrim(sku)) > 0);
exception when duplicate_object then null; end $$;

create index if not exists ix_products_store_status on public.products (store_id, status);
create index if not exists ix_products_name_trgm on public.products using gin (name extensions.gin_trgm_ops);
create index if not exists ix_products_sku_trgm on public.products using gin (sku extensions.gin_trgm_ops);

-- Protect ownership and archive bookkeeping from direct end-user writes
-- (merchants write through the 015 RPCs; this is defence in depth).
create or replace function app_private.products_guard()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if not app_private.is_trusted() then
    perform app_private.deny('products are changed through the merchant product functions');
  end if;
  if tg_op = 'UPDATE' and new.store_id is distinct from old.store_id then
    raise exception 'store_id: a product cannot move to another store' using errcode = '23514';
  end if;
  if tg_op = 'UPDATE' and old.status = 'ARCHIVED' and new.status = 'ACTIVE' then
    raise exception 'status: an archived product cannot be reactivated' using errcode = '23514';
  end if;
  return new;
end $$;
revoke all on function app_private.products_guard() from public, anon;
grant execute on function app_private.products_guard() to authenticated, service_role;

drop trigger if exists tr_products_guard on public.products;
create trigger tr_products_guard before insert or update on public.products
  for each row execute function app_private.products_guard();
