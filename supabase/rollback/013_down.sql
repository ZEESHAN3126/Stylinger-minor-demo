-- 013_down.sql: rollback of 013_m03_stores
-- LOCAL / test databases only. Run in reverse order (024 -> 009) with psql. Not a migration.

drop function if exists public.admin_list_store_applications(public.store_status);
drop function if exists public.approve_store(uuid);
drop function if exists public.reject_store(uuid, text);
drop function if exists app_private.review_store(uuid, public.store_status, text);
drop function if exists public.resubmit_store();
drop function if exists public.register_store(text, text, text, text, text, text, text, text[], int);
drop function if exists app_private.my_store_id();
drop trigger if exists tr_auth_email_confirmed on auth.users;
drop trigger if exists tr_stores_notify on public.stores;
drop trigger if exists tr_stores_guard on public.stores;
drop trigger if exists tr_stores_owner on public.stores;
drop function if exists app_private.on_auth_email_confirmed();
drop function if exists app_private.stores_notify();
drop function if exists app_private.stores_guard();
drop function if exists app_private.stores_owner_is_merchant();
drop index if exists public.ux_stores_merchant;
drop index if exists public.ix_stores_status;
alter table public.stores drop constraint if exists ck_stores_threshold, drop constraint if exists ck_stores_mandatory;
alter table public.stores drop column if exists merchant_user_id, drop column if exists area, drop column if exists tags,
  drop column if exists opening_hours, drop column if exists low_stock_threshold, drop column if exists verification_status,
  drop column if exists submitted_at, drop column if exists reviewed_at, drop column if exists reviewed_by,
  drop column if exists rejection_reason;
drop type if exists public.store_status;
