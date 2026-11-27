-- 025_service_role_grants.sql
-- Newer hosted Supabase projects no longer grant table/function privileges to the API roles by
-- default (the local CLI stack still does). App roles are already granted explicitly in 019
-- (authenticated) and intentionally get nothing as anon. This migration gives service_role the
-- privileges the local stack gives it implicitly, so operator scripts (create_admin.py,
-- seed_demo.py, order import) behave the same on every Supabase project.
-- service_role is server-side only and already bypasses RLS; this does not change any RLS policy.
-- On the local stack this migration is a no-op.
-- Rollback: supabase/rollback/025_down.sql

grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

alter default privileges for role postgres in schema public grant all on tables to service_role;
alter default privileges for role postgres in schema public grant all on sequences to service_role;
alter default privileges for role postgres in schema public grant execute on functions to service_role;
