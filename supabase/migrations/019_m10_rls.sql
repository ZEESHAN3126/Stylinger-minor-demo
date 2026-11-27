-- 019_m10_rls.sql  (plan M-10; D-01, D-09, D-15, D-16, D-20; exceptions E-3, E-7)
-- Replaces every legacy policy on public tables (E-3: policies only, no table/data change).
-- New policies: TO authenticated, auth calls wrapped in (select ...) (advisor 0003), one permissive
-- policy per table/action (advisor 0006). No admin bypass on customer or merchant data (FR-165).
-- Legacy / out-of-scope tables keep RLS on with no policy (deny) and lose app-role grants.
-- E-7: anon loses every table privilege in public; authenticated keeps only what its policies need.
-- Rollback: supabase/rollback/019_down.sql (recreates the 007 policies and default grants)

-- 1. Drop all existing policies on public tables (the 49 legacy policies from 007).
do $$
declare r record;
begin
  for r in select schemaname, tablename, policyname from pg_policies where schemaname = 'public' loop
    execute format('drop policy %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

-- 2. Make sure RLS is on everywhere in public.
do $$
declare r record;
begin
  for r in select c.relname from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' loop
    execute format('alter table public.%I enable row level security', r.relname);
  end loop;
end $$;

-- 3. Privileges: start from nothing for app roles, then grant exactly what is used.
revoke all on all tables in schema public from anon, authenticated;

grant select, update on public.profiles to authenticated;
grant select, update on public.stores to authenticated;
grant select on public.products, public.product_sizes, public.product_stock_totals, public.categories to authenticated;
grant select, insert, update, delete on public.product_images to authenticated;
grant select, insert, update, delete on public.wardrobes, public.wardrobe_items to authenticated;
grant select on public.outfit_rules, public.outfit_rule_slots, public.color_neutrals, public.color_compatibility to authenticated;
grant select on public.orders, public.order_items to authenticated;
grant select, update on public.notifications to authenticated;
-- service_role keeps its default full access (operator scripts, order import, FastAPI lockout).

-- Helper for the admin store view (FR-172): merchant e-mail verified?
create or replace function app_private.email_verified(p_user_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$ select coalesce((select u.email_confirmed_at is not null from auth.users u where u.id = p_user_id), false) $$;
revoke all on function app_private.email_verified(uuid) from public, anon;
grant execute on function app_private.email_verified(uuid) to authenticated, service_role;

-- 4. Policies ----------------------------------------------------------------
-- profiles: self only (role/email/lockout protected by tr_profiles_guard).
create policy profiles_select_self on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy profiles_update_self on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- stores: merchant own; customers VERIFIED only (FR-160); admin all reviewable applications (FR-172).
create policy stores_select on public.stores for select to authenticated
  using (
    merchant_user_id = (select auth.uid())
    or (verification_status = 'VERIFIED' and (select app_private.is_customer()))
    or ((select app_private.is_admin()) and app_private.email_verified(merchant_user_id))
  );
create policy stores_update_own on public.stores for update to authenticated
  using (merchant_user_id = (select auth.uid())) with check (merchant_user_id = (select auth.uid()));

-- products / sizes: owning merchant only; customers use the catalog RPCs (022); admin none (FR-165).
create policy products_select_own on public.products for select to authenticated
  using (store_id = (select app_private.my_store_id()));
create policy product_sizes_select_own on public.product_sizes for select to authenticated
  using (exists (select 1 from public.products p
                  where p.id = product_sizes.product_id and p.store_id = (select app_private.my_store_id())));
create policy product_images_all_own on public.product_images for all to authenticated
  using (exists (select 1 from public.products p
                  where p.id = product_images.product_id and p.store_id = (select app_private.my_store_id())))
  with check (exists (select 1 from public.products p
                  where p.id = product_images.product_id and p.store_id = (select app_private.my_store_id())));

-- categories and outfit rule data: read-only reference data.
create policy categories_select on public.categories for select to authenticated using (true);
create policy outfit_rules_select on public.outfit_rules for select to authenticated using (true);
create policy outfit_rule_slots_select on public.outfit_rule_slots for select to authenticated using (true);
create policy color_neutrals_select on public.color_neutrals for select to authenticated using (true);
create policy color_compatibility_select on public.color_compatibility for select to authenticated using (true);

-- wardrobe: the owning customer only, no admin bypass (FR-031, FR-165).
create policy wardrobes_all_own on public.wardrobes for all to authenticated
  using (customer_id = (select auth.uid()) and (select app_private.is_customer()))
  with check (customer_id = (select auth.uid()) and (select app_private.is_customer()));
create policy wardrobe_items_all_own on public.wardrobe_items for all to authenticated
  using (exists (select 1 from public.wardrobes w
                  where w.id = wardrobe_items.wardrobe_id and w.customer_id = (select auth.uid())))
  with check (exists (select 1 from public.wardrobes w
                  where w.id = wardrobe_items.wardrobe_id and w.customer_id = (select auth.uid())));

-- orders: read-only; customer own, merchant own store; admin none (FR-071, FR-137, FR-165).
create policy orders_select_own on public.orders for select to authenticated
  using (customer_id = (select auth.uid()) or store_id = (select app_private.my_store_id()));
create policy order_items_select_own on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_items.order_id));

-- notifications: recipient only (FR-078, FR-082); update limited to is_read by tr_notifications_guard.
create policy notifications_select_own on public.notifications for select to authenticated
  using (profile_id = (select auth.uid()));
create policy notifications_update_own on public.notifications for update to authenticated
  using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));

-- Legacy / out of scope (no policies => deny; no grants for app roles):
-- inventory, store_members, qr_codes, outfits, outfit_items, recommendations, recommendation_feedback,
-- addresses, style_preferences, body_profile, face_profile, color_profile, activity_logs.
