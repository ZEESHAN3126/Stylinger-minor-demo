-- 022_m13_catalog_rpcs.sql  (plan M-13; D-06/D-08 visibility)
-- Customer catalog (FR-043..054, FR-059, FR-062..068, FR-160, FR-166). Only ACTIVE products of VERIFIED
-- stores; per-size availability label and effective price; never the stock quantity (FR-050).
-- SECURITY DEFINER because customers have no direct SELECT on products/product_sizes.
-- Assumption G-6: a QR code of an archived product returns 'product_not_available'.
-- Rollback: supabase/rollback/022_down.sql

create or replace function app_private.require_customer()
returns void
language plpgsql stable set search_path = ''
as $$
begin
  if not app_private.is_customer() then perform app_private.deny('the catalog is available to customers'); end if;
end $$;
revoke all on function app_private.require_customer() from public, anon;
grant execute on function app_private.require_customer() to authenticated;

-- One catalog row as JSON (shared by search / product lookup).
create or replace function app_private.catalog_row(p_product_id uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'product_id', p.id, 'store_id', s.id, 'store_name', s.name, 'sku', p.sku, 'name', p.name,
    'description', p.description, 'category_id', c.id, 'category', c.name, 'color', p.color,
    'image_ref', coalesce(p.image_ref,
                  (select pi.image_url from public.product_images pi where pi.product_id = p.id
                    order by pi.is_primary desc, pi.sort_order limit 1)),
    'base_price', p.price,
    'min_price', (select min(coalesce(ps.variant_price, p.price)) from public.product_sizes ps where ps.product_id = p.id),
    'max_price', (select max(coalesce(ps.variant_price, p.price)) from public.product_sizes ps where ps.product_id = p.id),
    'sizes', coalesce((select jsonb_agg(jsonb_build_object(
                'size_id', ps.id, 'size_value', ps.size_value,
                'effective_price', coalesce(ps.variant_price, p.price),
                'availability', public.size_availability(ps.stock_quantity, s.low_stock_threshold))
              order by ps.created_at, ps.size_value)
              from public.product_sizes ps where ps.product_id = p.id), '[]'::jsonb))
  from public.products p
  join public.stores s on s.id = p.store_id
  join public.categories c on c.id = p.category_id
  where p.id = p_product_id and p.status = 'ACTIVE' and s.verification_status = 'VERIFIED'
$$;
revoke all on function app_private.catalog_row(uuid) from public, anon, authenticated;

-- Search by name or SKU, filter by category and/or store (FR-051, FR-114/115 style paging).
create or replace function public.catalog_search(
  p_query text default null, p_category_id uuid default null, p_store_id uuid default null,
  p_limit int default 20, p_offset int default 0)
returns setof jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare v_q text := nullif(btrim(p_query), '');
begin
  perform app_private.require_customer();
  return query
    select app_private.catalog_row(p.id)
      from public.products p join public.stores s on s.id = p.store_id
     where p.status = 'ACTIVE' and s.verification_status = 'VERIFIED'
       and (p_category_id is null or p.category_id = p_category_id)
       and (p_store_id is null or p.store_id = p_store_id)
       and (v_q is null or p.name ilike '%' || v_q || '%' or p.sku ilike '%' || v_q || '%')
     order by p.name, p.id
     limit least(greatest(coalesce(p_limit, 20), 1), 100) offset greatest(coalesce(p_offset, 0), 0);
end $$;

create or replace function public.catalog_product(p_store_id uuid, p_sku text)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare v_id uuid;
begin
  perform app_private.require_customer();
  select p.id into v_id from public.products p where p.store_id = p_store_id and p.sku = btrim(p_sku);
  return app_private.catalog_row(v_id);   -- NULL when missing, archived or store not verified
end $$;

-- Verified stores only (FR-063, FR-160). Distance (Could) computed client-side from lat/long.
create or replace function public.list_visible_stores(p_city text default null)
returns table (store_id uuid, name text, address text, area text, city text, description text, phone text,
               opening_hours text, tags text[], latitude numeric, longitude numeric, logo_url text)
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform app_private.require_customer();
  return query
    select s.id, s.name, s.address, s.area, s.city, s.description, s.business_phone, s.opening_hours, s.tags,
           s.latitude, s.longitude, s.logo_url
      from public.stores s
     where s.verification_status = 'VERIFIED' and (p_city is null or lower(s.city) = lower(btrim(p_city)))
     order by s.name;
end $$;

-- QR resolution (FR-055..061, FR-166): STYLINGER:PRODUCT:<store_uuid>:<sku> | STYLINGER:STORE:<store_uuid>
create or replace function public.resolve_qr(p_code text)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_parts text[] := string_to_array(btrim(coalesce(p_code, '')), ':');
  v_store uuid;
  v_status public.store_status;
  v_pstatus public.product_status;
  v_sku text;
begin
  perform app_private.require_customer();
  if array_length(v_parts, 1) is null or upper(v_parts[1]) <> 'STYLINGER' or array_length(v_parts, 1) < 3 then
    return jsonb_build_object('result', 'not_recognized');
  end if;
  begin
    v_store := v_parts[3]::uuid;
  exception when invalid_text_representation then
    return jsonb_build_object('result', 'not_recognized');
  end;
  select s.verification_status into v_status from public.stores s where s.id = v_store;
  if not found then return jsonb_build_object('result', 'not_recognized'); end if;
  if v_status <> 'VERIFIED' then return jsonb_build_object('result', 'store_not_available'); end if;

  if upper(v_parts[2]) = 'STORE' and array_length(v_parts, 1) = 3 then
    return jsonb_build_object('result', 'store', 'store_id', v_store);
  elsif upper(v_parts[2]) = 'PRODUCT' and array_length(v_parts, 1) >= 4 then
    v_sku := array_to_string(v_parts[4:], ':');          -- SKUs may contain ':'
    select p.status into v_pstatus from public.products p where p.store_id = v_store and p.sku = v_sku;
    if not found then return jsonb_build_object('result', 'not_recognized'); end if;
    if v_pstatus <> 'ACTIVE' then return jsonb_build_object('result', 'product_not_available'); end if;
    return jsonb_build_object('result', 'product', 'store_id', v_store, 'sku', v_sku);
  end if;
  return jsonb_build_object('result', 'not_recognized');
end $$;

revoke all on function public.catalog_search(text, uuid, uuid, int, int) from public, anon;
revoke all on function public.catalog_product(uuid, text) from public, anon;
revoke all on function public.list_visible_stores(text) from public, anon;
revoke all on function public.resolve_qr(text) from public, anon;
grant execute on function public.catalog_search(text, uuid, uuid, int, int) to authenticated;
grant execute on function public.catalog_product(uuid, text) to authenticated;
grant execute on function public.list_visible_stores(text) to authenticated;
grant execute on function public.resolve_qr(text) to authenticated;
