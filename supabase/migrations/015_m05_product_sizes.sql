-- 015_m05_product_sizes.sql  (plan M-05; D-08)
-- Per-size stock (FR-111, FR-169), variant price (FR-108), derived totals (FR-148),
-- availability (FR-047/050/117), >=1 size per active product (FR-112), low-stock notification (FR-084/117).
-- Merchant write path: RPCs below (server-side validation with field-named messages, NFR-021, UI-005).
-- Legacy public.inventory and products.sizes are not migrated (no store link, wrong grain).
-- Rollback: supabase/rollback/015_down.sql

create table if not exists public.product_sizes (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  size_value text not null,
  stock_quantity int not null default 0,
  variant_price numeric(10,2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ux_product_sizes_value unique (product_id, size_value),
  constraint ck_product_sizes_value check (length(btrim(size_value)) > 0),
  constraint ck_product_sizes_stock check (stock_quantity >= 0),
  constraint ck_product_sizes_variant_price check (variant_price is null or variant_price > 0)
);
alter table public.product_sizes enable row level security;
create index if not exists ix_product_sizes_product on public.product_sizes (product_id);

drop trigger if exists tr_product_sizes_updated_at on public.product_sizes;
create trigger tr_product_sizes_updated_at before update on public.product_sizes
  for each row execute function public.update_updated_at_column();

-- Defence in depth: end users write sizes only through the RPCs.
create or replace function app_private.product_sizes_guard()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if not app_private.is_trusted() then
    perform app_private.deny('sizes are changed through the merchant product functions');
  end if;
  return coalesce(new, old);
end $$;
revoke all on function app_private.product_sizes_guard() from public, anon;
grant execute on function app_private.product_sizes_guard() to authenticated, service_role;
drop trigger if exists tr_product_sizes_guard on public.product_sizes;
create trigger tr_product_sizes_guard before insert or update or delete on public.product_sizes
  for each row execute function app_private.product_sizes_guard();

-- FR-112: an ACTIVE product has at least one size (checked at commit).
create or replace function app_private.check_product_has_size()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare v_product uuid;
begin
  if tg_table_name = 'products' then
    v_product := (to_jsonb(new) ->> 'id')::uuid;
  else
    v_product := coalesce((to_jsonb(old) ->> 'product_id')::uuid, (to_jsonb(new) ->> 'product_id')::uuid);
  end if;
  if exists (select 1 from public.products p where p.id = v_product and p.status = 'ACTIVE')
     and not exists (select 1 from public.product_sizes s where s.product_id = v_product) then
    raise exception 'sizes: an active product needs at least one size with its stock quantity' using errcode = '23514';
  end if;
  return null;
end $$;
revoke all on function app_private.check_product_has_size() from public, anon, authenticated;

drop trigger if exists tr_products_has_size on public.products;
create constraint trigger tr_products_has_size after insert or update of status on public.products
  deferrable initially deferred for each row execute function app_private.check_product_has_size();
drop trigger if exists tr_product_sizes_has_size on public.product_sizes;
create constraint trigger tr_product_sizes_has_size after delete or update of product_id on public.product_sizes
  deferrable initially deferred for each row execute function app_private.check_product_has_size();

-- Availability label (SDD Table 6.2): stock 0 -> OUT_OF_STOCK, <= threshold -> LOW_STOCK.
create or replace function public.size_availability(p_stock int, p_threshold int)
returns text
language sql immutable set search_path = ''
as $$
  select case when p_stock <= 0 then 'OUT_OF_STOCK'
              when p_stock <= coalesce(p_threshold, 5) then 'LOW_STOCK'
              else 'IN_STOCK' end
$$;

-- Effective price per size (FR-108).
create or replace function public.effective_price(p_size public.product_sizes)
returns numeric
language sql stable set search_path = ''
as $$ select coalesce(p_size.variant_price, (select p.price from public.products p where p.id = p_size.product_id)) $$;

-- Derived total stock (FR-148): never stored, never editable. security_invoker => RLS of the caller.
create or replace view public.product_stock_totals with (security_invoker = on) as
  select s.product_id, sum(s.stock_quantity)::int as total_stock, count(*)::int as size_count
  from public.product_sizes s group by s.product_id;

-- Low-stock notification to the merchant (FR-084, FR-117, SD-5).
create or replace function app_private.product_sizes_low_stock()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare v_threshold int; v_merchant uuid; v_name text; v_sku text;
begin
  select st.low_stock_threshold, st.merchant_user_id, p.name, p.sku
    into v_threshold, v_merchant, v_name, v_sku
    from public.products p join public.stores st on st.id = p.store_id
   where p.id = new.product_id and p.status = 'ACTIVE';
  if not found then return new; end if;
  if new.stock_quantity <= v_threshold
     and (tg_op = 'INSERT' or old.stock_quantity > v_threshold) then
    perform app_private.notify(v_merchant, 'LOW_STOCK', 'Low stock: ' || v_name,
      'Size ' || new.size_value || ' of ' || v_name || ' (SKU ' || v_sku || ') has ' || new.stock_quantity ||
      ' left (threshold ' || v_threshold || ').');
  end if;
  return new;
end $$;
revoke all on function app_private.product_sizes_low_stock() from public, anon, authenticated;
drop trigger if exists tr_product_sizes_low_stock on public.product_sizes;
create trigger tr_product_sizes_low_stock after insert or update of stock_quantity on public.product_sizes
  for each row execute function app_private.product_sizes_low_stock();

-- ── Merchant write RPCs ─────────────────────────────────────────────────────
-- Create or update one product with its full size list (FR-105..112).
-- p_sizes: [{"size_value":"M","stock_quantity":3,"variant_price":499.00|null}, ...]
-- Sizes not in the list are removed. Returns the product id.
create or replace function public.merchant_save_product(
  p_product_id uuid, p_sku text, p_name text, p_category_id uuid, p_price numeric,
  p_sizes jsonb, p_description text default null, p_color text default null, p_image_ref text default null)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_store uuid := app_private.my_store_id();
  v_id uuid := p_product_id;
  v_size jsonb;
  v_values text[] := '{}'::text[];
  v_value text;
  v_stock int;
  v_vprice numeric;
begin
  if not app_private.is_merchant() or v_store is null then
    perform app_private.deny('only a merchant with a registered store can manage products');
  end if;
  if length(btrim(coalesce(p_name, ''))) = 0 then raise exception 'name: is required' using errcode = '22023'; end if;
  if length(btrim(coalesce(p_sku, ''))) = 0 then raise exception 'sku: is required' using errcode = '22023'; end if;
  if p_category_id is null or not exists (select 1 from public.categories c where c.id = p_category_id) then
    raise exception 'category: is required' using errcode = '22023';
  end if;
  perform app_private.assert_money('price', p_price);
  if p_sizes is null or jsonb_typeof(p_sizes) <> 'array' or jsonb_array_length(p_sizes) = 0 then
    raise exception 'sizes: at least one size with its stock quantity is required' using errcode = '22023';
  end if;
  for v_size in select * from jsonb_array_elements(p_sizes) loop
    v_value := btrim(coalesce(v_size ->> 'size_value', ''));
    if v_value = '' then raise exception 'size_value: is required' using errcode = '22023'; end if;
    if v_value = any (v_values) then
      raise exception 'size_value: size "%" is listed twice', v_value using errcode = '23505';
    end if;
    v_values := v_values || v_value;
    perform app_private.parse_stock('stock_quantity', v_size -> 'stock_quantity');
    if v_size ? 'variant_price' and jsonb_typeof(v_size -> 'variant_price') <> 'null' then
      if jsonb_typeof(v_size -> 'variant_price') <> 'number' then
        raise exception 'variant_price: must be greater than 0 with at most 2 decimal places' using errcode = '22023';
      end if;
      perform app_private.assert_money('variant_price', (v_size ->> 'variant_price')::numeric);
    end if;
  end loop;

  if v_id is null then
    if exists (select 1 from public.products where store_id = v_store and sku = btrim(p_sku)) then
      raise exception 'sku: already used by another product in this store' using errcode = '23505';
    end if;
    insert into public.products (store_id, sku, name, category_id, price, description, color, image_ref, status)
    values (v_store, btrim(p_sku), btrim(p_name), p_category_id, p_price, p_description, nullif(btrim(p_color), ''),
            p_image_ref, 'ACTIVE')
    returning id into v_id;
  else
    if not exists (select 1 from public.products where id = v_id and store_id = v_store) then
      perform app_private.deny('product not found in your store');
    end if;
    if exists (select 1 from public.products where id = v_id and status = 'ARCHIVED') then
      raise exception 'status: an archived product cannot be edited' using errcode = '23514';
    end if;
    if exists (select 1 from public.products where store_id = v_store and sku = btrim(p_sku) and id <> v_id) then
      raise exception 'sku: already used by another product in this store' using errcode = '23505';
    end if;
    update public.products set sku = btrim(p_sku), name = btrim(p_name), category_id = p_category_id, price = p_price,
           description = p_description, color = nullif(btrim(p_color), ''), image_ref = p_image_ref
     where id = v_id;
    delete from public.product_sizes where product_id = v_id and size_value <> all (v_values);
  end if;

  for v_size in select * from jsonb_array_elements(p_sizes) loop
    v_value := btrim(v_size ->> 'size_value');
    v_stock := app_private.parse_stock('stock_quantity', v_size -> 'stock_quantity');
    v_vprice := case when jsonb_typeof(v_size -> 'variant_price') = 'number' then (v_size ->> 'variant_price')::numeric end;
    insert into public.product_sizes (product_id, size_value, stock_quantity, variant_price)
    values (v_id, v_value, v_stock, v_vprice)
    on conflict (product_id, size_value) do update
      set stock_quantity = excluded.stock_quantity, variant_price = excluded.variant_price;
  end loop;
  return v_id;
end $$;

-- Set (p_delta = false) or adjust (p_delta = true) the stock of one size (FR-111, FR-116, FR-169).
create or replace function public.merchant_update_size_stock(p_size_id uuid, p_quantity jsonb, p_delta boolean default false)
returns int
language plpgsql security definer set search_path = ''
as $$
declare v_store uuid := app_private.my_store_id(); v_current int; v_new numeric; v_q numeric;
begin
  if not app_private.is_merchant() or v_store is null then perform app_private.deny(); end if;
  select s.stock_quantity into v_current
    from public.product_sizes s join public.products p on p.id = s.product_id
   where s.id = p_size_id and p.store_id = v_store and p.status = 'ACTIVE'
   for update of s;
  if not found then perform app_private.deny('size not found in your store'); end if;
  if p_quantity is null or jsonb_typeof(p_quantity) <> 'number' then
    raise exception 'stock_quantity: must be a whole number' using errcode = '22023';
  end if;
  v_q := (p_quantity #>> '{}')::numeric;
  if v_q <> trunc(v_q) then raise exception 'stock_quantity: must be a whole number' using errcode = '22023'; end if;
  v_new := case when p_delta then v_current + v_q else v_q end;
  if v_new < 0 then
    raise exception 'stock_quantity: stock cannot go below zero' using errcode = '22023';
  end if;
  if v_new > 2147483647 then raise exception 'stock_quantity: too large' using errcode = '22023'; end if;
  update public.product_sizes set stock_quantity = v_new::int where id = p_size_id;
  return v_new::int;
end $$;

-- Archive (FR-104). The UI asks for confirmation first. Purged after 90 days (021).
create or replace function public.merchant_archive_product(p_product_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not app_private.is_merchant() then perform app_private.deny(); end if;
  update public.products set status = 'ARCHIVED', archived_at = now()
   where id = p_product_id and store_id = app_private.my_store_id() and status = 'ACTIVE';
  if not found then perform app_private.deny('active product not found in your store'); end if;
end $$;

revoke all on function public.merchant_save_product(uuid, text, text, uuid, numeric, jsonb, text, text, text) from public, anon;
revoke all on function public.merchant_update_size_stock(uuid, jsonb, boolean) from public, anon;
revoke all on function public.merchant_archive_product(uuid) from public, anon;
grant execute on function public.merchant_save_product(uuid, text, text, uuid, numeric, jsonb, text, text, text) to authenticated;
grant execute on function public.merchant_update_size_stock(uuid, jsonb, boolean) to authenticated;
grant execute on function public.merchant_archive_product(uuid) to authenticated;
revoke all on function public.size_availability(int, int) from public, anon;
grant execute on function public.size_availability(int, int) to authenticated, service_role;
revoke all on function public.effective_price(public.product_sizes) from public, anon;
grant execute on function public.effective_price(public.product_sizes) to authenticated, service_role;
