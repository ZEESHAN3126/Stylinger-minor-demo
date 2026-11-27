-- 013_m03_stores.sql  (plan M-03; D-05, D-06)
-- One store per merchant, PENDING/VERIFIED/REJECTED with the FR-168 transition rules,
-- re-verification (FR-164), notifications (FR-161, FR-163, FR-174), approval RPCs.
-- NOT NULL columns are added directly; the migration fails safely if legacy store rows exist.
-- Assumptions: G-7 merchants with PENDING/REJECTED stores may manage products (hidden from customers);
--              G-8 no approval notification; G-9 reviewer recorded in reviewed_by (cheap audit).
-- Rollback: supabase/rollback/013_down.sql

do $$ begin
  create type public.store_status as enum ('PENDING', 'VERIFIED', 'REJECTED');
exception when duplicate_object then null; end $$;

alter table public.stores
  add column if not exists merchant_user_id uuid not null references public.profiles (id) on delete cascade,
  add column if not exists area text not null,
  add column if not exists tags text[] not null default '{}',
  add column if not exists opening_hours text,
  add column if not exists low_stock_threshold int not null default 5,
  add column if not exists verification_status public.store_status not null default 'PENDING',
  add column if not exists submitted_at timestamptz not null default now(),
  add column if not exists reviewed_at timestamptz,
  add column if not exists reviewed_by uuid references public.profiles (id) on delete set null,
  add column if not exists rejection_reason text;

create unique index if not exists ux_stores_merchant on public.stores (merchant_user_id);
create index if not exists ix_stores_status on public.stores (verification_status);

do $$ begin
  alter table public.stores add constraint ck_stores_threshold check (low_stock_threshold >= 0);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.stores add constraint ck_stores_mandatory check (
    length(btrim(name)) > 0 and length(btrim(coalesce(address, ''))) > 0
    and length(btrim(area)) > 0 and length(btrim(coalesce(city, ''))) > 0);
exception when duplicate_object then null; end $$;

-- A store's owner must be a merchant.
create or replace function app_private.stores_owner_is_merchant()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.profiles p where p.id = new.merchant_user_id and p.role = 'merchant') then
    raise exception 'merchant_user_id: store owner must be a merchant' using errcode = '23514';
  end if;
  return new;
end $$;

-- Status machine + column protection. INVOKER, so it can tell end users from trusted code.
create or replace function app_private.stores_guard()
returns trigger
language plpgsql set search_path = ''
as $$
declare v_trusted boolean := app_private.is_trusted();
begin
  if tg_op = 'INSERT' then
    if not v_trusted then perform app_private.deny('stores are created with register_store()'); end if;
    new.verification_status := 'PENDING';
    new.verified := false;
    return new;
  end if;

  if not v_trusted then
    if new.id is distinct from old.id or new.merchant_user_id is distinct from old.merchant_user_id
       or new.verification_status is distinct from old.verification_status
       or new.submitted_at is distinct from old.submitted_at or new.reviewed_at is distinct from old.reviewed_at
       or new.reviewed_by is distinct from old.reviewed_by or new.rejection_reason is distinct from old.rejection_reason
       or new.verified is distinct from old.verified or new.created_at is distinct from old.created_at then
      perform app_private.deny('protected store field');
    end if;
  end if;

  -- FR-164: a Verified store whose name/address/area/city changes returns to Pending.
  if old.verification_status = 'VERIFIED' and new.verification_status = 'VERIFIED'
     and (new.name is distinct from old.name or new.address is distinct from old.address
          or new.area is distinct from old.area or new.city is distinct from old.city) then
    new.verification_status := 'PENDING';
    new.submitted_at := now();
    new.reviewed_at := null;
    new.reviewed_by := null;
  end if;

  -- FR-168: only P->V, P->R, R->P, V->P.
  if new.verification_status is distinct from old.verification_status
     and not ((old.verification_status, new.verification_status) in
              (('PENDING','VERIFIED'), ('PENDING','REJECTED'), ('REJECTED','PENDING'), ('VERIFIED','PENDING'))) then
    raise exception 'verification_status: transition % -> % is not allowed', old.verification_status, new.verification_status
      using errcode = '23514';
  end if;

  new.verified := (new.verification_status = 'VERIFIED');   -- legacy boolean kept in sync
  return new;
end $$;

-- Notifications after status changes / new applications.
create or replace function app_private.stores_notify()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare v_email_ok boolean;
begin
  select u.email_confirmed_at is not null into v_email_ok from auth.users u where u.id = new.merchant_user_id;

  if tg_op = 'INSERT' then
    if v_email_ok then   -- FR-172/FR-163: only reviewable after e-mail verification
      perform app_private.notify_admins('STORE_REGISTRATION', 'New store application',
        'Store "' || new.name || '" is waiting for review.');
    end if;
    return new;
  end if;

  if new.verification_status = old.verification_status then return new; end if;

  if new.verification_status = 'REJECTED' then                                -- FR-161
    perform app_private.notify(new.merchant_user_id, 'STORE_REGISTRATION', 'Store application rejected',
      'Your store "' || new.name || '" was rejected' ||
      coalesce(': ' || nullif(btrim(new.rejection_reason), ''), '.') || ' You can correct it and resubmit.');
  elsif new.verification_status = 'PENDING' and old.verification_status = 'REJECTED' then   -- FR-162/163
    if v_email_ok then
      perform app_private.notify_admins('STORE_REGISTRATION', 'Store application resubmitted',
        'Store "' || new.name || '" was resubmitted for review.');
    end if;
  elsif new.verification_status = 'PENDING' and old.verification_status = 'VERIFIED' then   -- FR-164/174/163
    perform app_private.notify(new.merchant_user_id, 'STORE_REGISTRATION', 'Store needs re-verification',
      'Your store "' || new.name || '" changed name, address, area or city and is hidden from customers until it is approved again.');
    perform app_private.notify_admins('STORE_REGISTRATION', 'Store needs re-verification',
      'Store "' || new.name || '" changed key details and is waiting for review.');
  end if;
  return new;
end $$;

-- FR-172: a store created before e-mail verification becomes reviewable once the merchant confirms.
create or replace function app_private.on_auth_email_confirmed()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare s record;
begin
  if old.email_confirmed_at is null and new.email_confirmed_at is not null then
    for s in select st.name from public.stores st
              where st.merchant_user_id = new.id and st.verification_status = 'PENDING' loop
      perform app_private.notify_admins('STORE_REGISTRATION', 'New store application',
        'Store "' || s.name || '" is waiting for review.');
    end loop;
  end if;
  return new;
end $$;

revoke all on function app_private.stores_owner_is_merchant() from public, anon, authenticated;
revoke all on function app_private.stores_notify() from public, anon, authenticated;
revoke all on function app_private.on_auth_email_confirmed() from public, anon, authenticated;
revoke all on function app_private.stores_guard() from public, anon;
grant execute on function app_private.stores_guard() to authenticated, service_role;

drop trigger if exists tr_stores_owner on public.stores;
create trigger tr_stores_owner before insert or update of merchant_user_id on public.stores
  for each row execute function app_private.stores_owner_is_merchant();
drop trigger if exists tr_stores_guard on public.stores;
create trigger tr_stores_guard before insert or update on public.stores
  for each row execute function app_private.stores_guard();
drop trigger if exists tr_stores_notify on public.stores;
-- Plain AFTER UPDATE: the status can be changed by tr_stores_guard (FR-164), which UPDATE OF would miss.
create trigger tr_stores_notify after insert or update on public.stores
  for each row execute function app_private.stores_notify();
drop trigger if exists tr_auth_email_confirmed on auth.users;
create trigger tr_auth_email_confirmed after update of email_confirmed_at on auth.users
  for each row execute function app_private.on_auth_email_confirmed();

-- ── RPCs ────────────────────────────────────────────────────────────────────
-- Merchant: create the single store application (FR-153).
create or replace function public.register_store(
  p_name text, p_address text, p_area text, p_city text,
  p_description text default null, p_phone text default null, p_opening_hours text default null,
  p_tags text[] default '{}', p_low_stock_threshold int default 5)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare v_id uuid;
begin
  if not app_private.is_merchant() then perform app_private.deny('only merchants can register a store'); end if;
  if exists (select 1 from public.stores where merchant_user_id = auth.uid()) then
    raise exception 'store: a merchant can register only one store' using errcode = '23505';
  end if;
  if length(btrim(coalesce(p_name, ''))) = 0 then raise exception 'name: is required' using errcode = '22023'; end if;
  if length(btrim(coalesce(p_address, ''))) = 0 then raise exception 'address: is required' using errcode = '22023'; end if;
  if length(btrim(coalesce(p_area, ''))) = 0 then raise exception 'area: is required' using errcode = '22023'; end if;
  if length(btrim(coalesce(p_city, ''))) = 0 then raise exception 'city: is required' using errcode = '22023'; end if;
  if p_low_stock_threshold is null or p_low_stock_threshold < 0 then
    raise exception 'low_stock_threshold: must be a whole number of 0 or more' using errcode = '22023';
  end if;
  insert into public.stores (merchant_user_id, name, address, area, city, description, business_phone,
                             opening_hours, tags, low_stock_threshold, verification_status, submitted_at)
  values (auth.uid(), btrim(p_name), btrim(p_address), btrim(p_area), btrim(p_city), p_description, p_phone,
          p_opening_hours, coalesce(p_tags, '{}'), p_low_stock_threshold, 'PENDING', now())
  returning id into v_id;
  return v_id;
end $$;

-- Merchant: REJECTED -> PENDING (FR-162).
create or replace function public.resubmit_store()
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not app_private.is_merchant() then perform app_private.deny(); end if;
  update public.stores set verification_status = 'PENDING', submitted_at = now(),
         reviewed_at = null, reviewed_by = null
   where merchant_user_id = auth.uid() and verification_status = 'REJECTED';
  if not found then
    raise exception 'verification_status: only a rejected store can be resubmitted' using errcode = '23514';
  end if;
end $$;

create or replace function app_private.review_store(p_store_id uuid, p_to public.store_status, p_reason text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare v_status public.store_status; v_email_ok boolean;
begin
  if not app_private.is_admin() then perform app_private.deny('only administrators can review stores'); end if;
  select s.verification_status, u.email_confirmed_at is not null into v_status, v_email_ok
    from public.stores s join auth.users u on u.id = s.merchant_user_id where s.id = p_store_id for update of s;
  if not found then raise exception 'store: not found' using errcode = 'P0002'; end if;
  if not v_email_ok then perform app_private.deny('store application is not available for review until the merchant e-mail is verified'); end if;
  if v_status <> 'PENDING' then
    raise exception 'verification_status: only a pending store can be approved or rejected' using errcode = '23514';
  end if;
  update public.stores set verification_status = p_to, reviewed_at = now(), reviewed_by = auth.uid(),
         rejection_reason = case when p_to = 'REJECTED' then nullif(btrim(p_reason), '') else null end
   where id = p_store_id;
end $$;
revoke all on function app_private.review_store(uuid, public.store_status, text) from public, anon, authenticated;

create or replace function public.approve_store(p_store_id uuid)
returns void language sql security definer set search_path = ''
as $$ select app_private.review_store(p_store_id, 'VERIFIED', null) $$;

create or replace function public.reject_store(p_store_id uuid, p_reason text default null)
returns void language sql security definer set search_path = ''
as $$ select app_private.review_store(p_store_id, 'REJECTED', p_reason) $$;

-- Admin: application list (FR-154/155/159), only for verified merchant e-mails (FR-172).
create or replace function public.admin_list_store_applications(p_status public.store_status default null)
returns table (store_id uuid, store_name text, address text, area text, city text, description text,
               phone text, opening_hours text, tags text[], verification_status public.store_status,
               submitted_at timestamptz, reviewed_at timestamptz, rejection_reason text,
               merchant_user_id uuid, merchant_name text, merchant_email text)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not app_private.is_admin() then perform app_private.deny(); end if;
  return query
    select s.id, s.name, s.address, s.area, s.city, s.description, s.business_phone, s.opening_hours, s.tags,
           s.verification_status, s.submitted_at, s.reviewed_at, s.rejection_reason,
           p.id, p.full_name, p.email
      from public.stores s
      join public.profiles p on p.id = s.merchant_user_id
      join auth.users u on u.id = s.merchant_user_id
     where u.email_confirmed_at is not null
       and (p_status is null or s.verification_status = p_status)
     order by s.submitted_at;
end $$;

revoke all on function public.register_store(text, text, text, text, text, text, text, text[], int) from public, anon;
revoke all on function public.resubmit_store() from public, anon;
revoke all on function public.approve_store(uuid) from public, anon;
revoke all on function public.reject_store(uuid, text) from public, anon;
revoke all on function public.admin_list_store_applications(public.store_status) from public, anon;
grant execute on function public.register_store(text, text, text, text, text, text, text, text[], int) to authenticated;
grant execute on function public.resubmit_store() to authenticated;
grant execute on function public.approve_store(uuid) to authenticated;
grant execute on function public.reject_store(uuid, text) to authenticated;
grant execute on function public.admin_list_store_applications(public.store_status) to authenticated;

-- Store owned by the caller (NULL if none). Used by policies and RPCs.
create or replace function app_private.my_store_id()
returns uuid
language sql stable security definer set search_path = ''
as $$ select s.id from public.stores s where s.merchant_user_id = auth.uid() $$;
revoke all on function app_private.my_store_id() from public, anon;
grant execute on function app_private.my_store_id() to authenticated, service_role;
