-- 021_m12_retention.sql  (plan M-12; D-18 part; exception E-4)
-- Daily retention jobs (FR-104, BR-014, OR-007): archived products after 90 days, notifications after
-- 90 days. Order lines survive product purge (E-2 + snapshot). Objects in Storage of purged products are
-- removed by the backend through the Storage API (SQL must not delete from storage.objects).
-- Schedule: 20:30 UTC = 02:00 IST, inside the Sunday maintenance window on Sundays (NFR-041).
-- Rollback: supabase/rollback/021_down.sql

create extension if not exists pg_cron;   -- E-4

create or replace function app_private.purge_archived_products(p_older_than interval default interval '90 days')
returns int
language plpgsql security definer set search_path = ''
as $$
declare n int;
begin
  delete from public.products where status = 'ARCHIVED' and archived_at < now() - p_older_than;
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function app_private.purge_old_notifications(p_older_than interval default interval '90 days')
returns int
language plpgsql security definer set search_path = ''
as $$
declare n int;
begin
  delete from public.notifications where created_at < now() - p_older_than;
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function app_private.purge_archived_products(interval) from public, anon, authenticated;
revoke all on function app_private.purge_old_notifications(interval) from public, anon, authenticated;

-- Notifications have no end-user DELETE policy, so only this job removes them.
do $$
begin
  perform cron.unschedule(jobid) from cron.job
   where jobname in ('stylinger_purge_archived_products', 'stylinger_purge_old_notifications');
  perform cron.schedule('stylinger_purge_archived_products', '30 20 * * *',
                        'select app_private.purge_archived_products()');
  perform cron.schedule('stylinger_purge_old_notifications', '45 20 * * *',
                        'select app_private.purge_old_notifications()');
end $$;
-- Orders older than 3 years (OR-007): no job until real order data exists (decision in tracker).
