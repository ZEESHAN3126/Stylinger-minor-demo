-- 009_down.sql: rollback of 009_m00_baseline_parity
-- LOCAL / test databases only. Run in reverse order (024 -> 009) with psql. Not a migration.

-- Do not run on a hosted project where ensure_rls / rls_auto_enable existed before 009 (platform feature).
drop event trigger if exists ensure_rls;
drop function if exists public.rls_auto_enable();
