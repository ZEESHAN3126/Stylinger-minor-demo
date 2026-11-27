-- 012_m02_profiles_roles.sql  (plan M-02; D-01, D-02, D-04; exception E-6)
-- Role immutability and secure signup (FR-012, FR-177), lockout/must-change columns (FR-150, FR-177).
-- Rollback: supabase/rollback/012_down.sql

alter table public.profiles
  add column if not exists failed_login_count int not null default 0,
  add column if not exists locked_until timestamptz,
  add column if not exists must_change_password boolean not null default false,
  add column if not exists full_name text generated always as
    (nullif(btrim(coalesce(first_name, '') || ' ' || coalesce(last_name, '')), '')) stored;

do $$ begin
  alter table public.profiles add constraint ck_profiles_failed_login_count check (failed_login_count >= 0);
exception when duplicate_object then null; end $$;

-- E-6: replace the signup trigger body. Only customer|merchant can come from client metadata;
-- anything else (including 'admin' or garbage) becomes customer. Never fails the signup.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_role_text text := lower(btrim(coalesce(v_meta ->> 'role', '')));
  v_role public.user_role := case when v_role_text in ('customer', 'merchant')
                                  then v_role_text::public.user_role else 'customer' end;
  v_first text := coalesce(nullif(btrim(v_meta ->> 'first_name'), ''), nullif(btrim(v_meta ->> 'full_name'), ''), '');
  v_last  text := coalesce(nullif(btrim(v_meta ->> 'last_name'), ''), '');
begin
  insert into public.profiles (id, email, first_name, last_name, role, avatar)
  values (new.id, new.email, v_first, v_last, v_role, '');

  if v_role = 'customer' then
    insert into public.wardrobes (customer_id, name, is_default) values (new.id, 'My Wardrobe', true);
  end if;

  perform app_private.notify(new.id, 'ACCOUNT_EVENT', 'Welcome to Stylinger',
    'Your ' || v_role::text || ' account has been created.');
  return new;
end $$;
revoke all on function public.handle_new_user() from public, anon, authenticated;

-- Guard: end users cannot change protected columns of any profile (including their own).
create or replace function app_private.profiles_guard()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if app_private.is_trusted() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    perform app_private.deny('profiles are created by the system at signup');
  end if;
  if new.id is distinct from old.id
     or new.role is distinct from old.role
     or new.email is distinct from old.email
     or new.failed_login_count is distinct from old.failed_login_count
     or new.locked_until is distinct from old.locked_until
     or new.must_change_password is distinct from old.must_change_password
     or new.created_at is distinct from old.created_at then
    perform app_private.deny('protected profile field');
  end if;
  return new;
end $$;
revoke all on function app_private.profiles_guard() from public, anon;
grant execute on function app_private.profiles_guard() to authenticated, service_role;

drop trigger if exists tr_profiles_guard on public.profiles;
create trigger tr_profiles_guard before insert or update on public.profiles
  for each row execute function app_private.profiles_guard();

-- FR-177: an administrator clears the must-change flag after auth.updateUser({password}).
create or replace function public.complete_password_change()
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then perform app_private.deny(); end if;
  update public.profiles set must_change_password = false where id = auth.uid();
end $$;
revoke all on function public.complete_password_change() from public, anon;
grant execute on function public.complete_password_change() to authenticated;

-- FR-150 lockout bookkeeping, used only by the FastAPI login proxy with the service role.
create or replace function public.auth_login_status(p_email text)
returns table (user_id uuid, locked_until timestamptz, is_locked boolean)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.locked_until, coalesce(p.locked_until > now(), false)
  from public.profiles p where lower(p.email) = lower(btrim(p_email))
$$;

create or replace function public.auth_record_login_failure(p_email text)
returns table (user_id uuid, failed_login_count int, locked_until timestamptz)
language plpgsql security definer set search_path = ''
as $$
declare r public.profiles%rowtype;
begin
  select * into r from public.profiles p where lower(p.email) = lower(btrim(p_email)) for update;
  if not found then return; end if;           -- unknown e-mail: nothing to record (FR-007 generic message)
  if r.locked_until is not null and r.locked_until > now() then
    return query select r.id, r.failed_login_count, r.locked_until; return;
  end if;
  r.failed_login_count := r.failed_login_count + 1;
  if r.failed_login_count >= 5 then
    r.locked_until := now() + interval '15 minutes';
    r.failed_login_count := 0;
    perform app_private.notify(r.id, 'ACCOUNT_EVENT', 'Account temporarily locked',
      'Your account was locked for 15 minutes after 5 failed sign-in attempts.');
  end if;
  update public.profiles p set failed_login_count = r.failed_login_count, locked_until = r.locked_until
   where p.id = r.id;
  return query select r.id, r.failed_login_count, r.locked_until;
end $$;

create or replace function public.auth_record_login_success(p_user_id uuid)
returns void
language sql security definer set search_path = ''
as $$
  update public.profiles set failed_login_count = 0, locked_until = null, last_login = now()
  where id = p_user_id
$$;

revoke all on function public.auth_login_status(text) from public, anon, authenticated;
revoke all on function public.auth_record_login_failure(text) from public, anon, authenticated;
revoke all on function public.auth_record_login_success(uuid) from public, anon, authenticated;
grant execute on function public.auth_login_status(text) to service_role;
grant execute on function public.auth_record_login_failure(text) to service_role;
grant execute on function public.auth_record_login_success(uuid) to service_role;
