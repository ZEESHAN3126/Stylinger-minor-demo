-- 021_down.sql: rollback of 021_m12_retention
-- LOCAL / test databases only. Run in reverse order (024 -> 009) with psql. Not a migration.

select cron.unschedule(jobid) from cron.job
 where jobname in ('stylinger_purge_archived_products', 'stylinger_purge_old_notifications');
drop function if exists app_private.purge_archived_products(interval);
drop function if exists app_private.purge_old_notifications(interval);
drop extension if exists pg_cron;   -- E-4 (only if nothing else uses it)
