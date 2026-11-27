-- 011_m09_notifications.sql  (plan M-09; D-13)  -- ordered before 012+ because their triggers notify.
-- notifications.type (SDD Table 6.2), server-side creation only, is_read-only updates by the recipient.
-- Rollback: supabase/rollback/011_down.sql

do $$ begin
  create type public.notification_type as enum
    ('ACCOUNT_EVENT', 'LOW_STOCK', 'ORDER_STATUS', 'STORE_REGISTRATION', 'SYSTEM_MESSAGE');
exception when duplicate_object then null; end $$;

alter table public.notifications
  add column if not exists type public.notification_type not null default 'SYSTEM_MESSAGE';

create index if not exists ix_notifications_recipient
  on public.notifications (profile_id, is_read, created_at desc);

-- Create one notification. Only callable from triggers / definer functions (no app-role grant).
create or replace function app_private.notify(
  p_recipient uuid, p_type public.notification_type, p_title text, p_body text)
returns void
language sql security definer set search_path = ''
as $$
  insert into public.notifications (profile_id, type, title, body)
  values (p_recipient, p_type, p_title, p_body)
$$;

-- One row per administrator (SDD D-10: per-recipient rows).
create or replace function app_private.notify_admins(
  p_type public.notification_type, p_title text, p_body text)
returns void
language sql security definer set search_path = ''
as $$
  insert into public.notifications (profile_id, type, title, body)
  select p.id, p_type, p_title, p_body from public.profiles p where p.role = 'admin'
$$;

revoke all on function app_private.notify(uuid, public.notification_type, text, text) from public, anon, authenticated;
revoke all on function app_private.notify_admins(public.notification_type, text, text) from public, anon, authenticated;

-- Column guard: an end user may only flip is_read on their own rows (FR-083).
create or replace function app_private.notifications_guard()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if not app_private.is_trusted() then
    if new.id is distinct from old.id or new.profile_id is distinct from old.profile_id
       or new.type is distinct from old.type or new.title is distinct from old.title
       or new.body is distinct from old.body or new.tag is distinct from old.tag
       or new.created_at is distinct from old.created_at then
      perform app_private.deny('only is_read can be changed on a notification');
    end if;
  end if;
  return new;
end $$;
revoke all on function app_private.notifications_guard() from public, anon;
grant execute on function app_private.notifications_guard() to authenticated, service_role;

drop trigger if exists tr_notifications_guard on public.notifications;
create trigger tr_notifications_guard before update on public.notifications
  for each row execute function app_private.notifications_guard();
