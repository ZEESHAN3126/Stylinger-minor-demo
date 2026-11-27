-- 011_down.sql: rollback of 011_m09_notifications
-- LOCAL / test databases only. Run in reverse order (024 -> 009) with psql. Not a migration.

drop trigger if exists tr_notifications_guard on public.notifications;
drop function if exists app_private.notifications_guard();
drop function if exists app_private.notify_admins(public.notification_type, text, text);
drop function if exists app_private.notify(uuid, public.notification_type, text, text);
drop index if exists public.ix_notifications_recipient;
alter table public.notifications drop column if exists type;
drop type if exists public.notification_type;
