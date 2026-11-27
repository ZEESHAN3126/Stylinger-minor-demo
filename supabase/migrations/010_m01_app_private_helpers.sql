-- 010_m01_app_private_helpers.sql  (plan M-01; discrepancy D-03 part)
-- Private schema (not exposed by PostgREST: config.toml api.schemas = public, graphql_public)
-- with role/ownership helpers used by RLS policies and RPCs.
-- Also pins search_path on the six legacy public functions (advisor lint 0011).
-- Legacy EXECUTE grants are revoked later (024, E-5), after the legacy policies are gone.
-- Rollback: supabase/rollback/010_down.sql

create schema if not exists app_private;
revoke all on schema app_private from public, anon;
grant usage on schema app_private to authenticated, service_role;

-- Role of the calling user (NULL for anon / no profile).
create or replace function app_private.my_role()
returns public.user_role
language sql stable security definer set search_path = ''
as $$ select p.role from public.profiles p where p.id = auth.uid() $$;

create or replace function app_private.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$ select coalesce(app_private.my_role() = 'admin'::public.user_role, false) $$;

create or replace function app_private.is_customer()
returns boolean
language sql stable security definer set search_path = ''
as $$ select coalesce(app_private.my_role() = 'customer'::public.user_role, false) $$;

create or replace function app_private.is_merchant()
returns boolean
language sql stable security definer set search_path = ''
as $$ select coalesce(app_private.my_role() = 'merchant'::public.user_role, false) $$;

-- "Trusted" = not a PostgREST end-user role. True for postgres, service_role,
-- supabase_auth_admin and for code running inside a SECURITY DEFINER function owned by postgres.
-- Deliberately SECURITY INVOKER so current_user is the effective caller.
create or replace function app_private.is_trusted()
returns boolean
language sql stable set search_path = ''
as $$ select current_user not in ('authenticated', 'anon') $$;

-- Raise the standard "not permitted" error (SQLSTATE 42501).
create or replace function app_private.deny(p_message text default 'not permitted')
returns void
language plpgsql stable set search_path = ''   -- only raises; STABLE so STABLE callers stay STABLE
as $$ begin raise exception '%', p_message using errcode = '42501'; end $$;

-- Validate a money value: > 0 and at most 2 decimal places (FR-112, OR-002).
create or replace function app_private.assert_money(p_field text, p_value numeric, p_nullable boolean default false)
returns void
language plpgsql immutable set search_path = ''
as $$
begin
  if p_value is null then
    if p_nullable then return; end if;
    raise exception '%: is required', p_field using errcode = '22023';
  end if;
  if p_value <= 0 or p_value <> round(p_value, 2) then
    raise exception '%: must be greater than 0 with at most 2 decimal places', p_field using errcode = '22023';
  end if;
end $$;

-- Validate a JSON stock value: a whole number >= 0 (FR-169). Returns it as int.
create or replace function app_private.parse_stock(p_field text, p_value jsonb)
returns int
language plpgsql immutable set search_path = ''
as $$
declare v numeric;
begin
  if p_value is null or jsonb_typeof(p_value) <> 'number' then
    raise exception '%: must be a whole number of 0 or more', p_field using errcode = '22023';
  end if;
  v := (p_value #>> '{}')::numeric;
  if v < 0 or v <> trunc(v) or v > 2147483647 then
    raise exception '%: must be a whole number of 0 or more', p_field using errcode = '22023';
  end if;
  return v::int;
end $$;

revoke all on all functions in schema app_private from public, anon;
grant execute on function app_private.my_role(), app_private.is_admin(), app_private.is_customer(),
  app_private.is_merchant(), app_private.is_trusted() to authenticated, service_role;
grant execute on function app_private.deny(text), app_private.assert_money(text, numeric, boolean),
  app_private.parse_stock(text, jsonb) to authenticated, service_role;

-- D-03: pin search_path on legacy public functions (bodies already use qualified names).
alter function public.is_admin() set search_path = '';
alter function public.get_store_role(uuid) set search_path = '';
alter function public.is_store_member(uuid) set search_path = '';
alter function public.update_updated_at_column() set search_path = '';
alter function public.update_inventory_last_updated_column() set search_path = '';
-- handle_new_user is replaced (with search_path) in 012.
