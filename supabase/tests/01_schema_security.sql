-- 01_schema_security.sql: structure, grants and function hardening (SEC-13, D-03, D-16, D-18..20)
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

-- Tables
select has_table('public', t, 'table ' || t || ' exists')
  from unnest(array['profiles','stores','products','product_sizes','product_images','categories','wardrobes',
                    'wardrobe_items','outfit_rules','outfit_rule_slots','color_neutrals','color_compatibility',
                    'orders','order_items','notifications']) t;
select is((select count(*)::int from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'), 28,
          '23 baseline + 5 new tables');
select is((select count(*)::int from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'
             and not relrowsecurity), 0, 'RLS enabled on every public table');
select has_view('public', 'product_stock_totals', 'derived stock view exists');

-- Enums (SDD Table 6.2)
select enum_has_labels('public', 'store_status', array['PENDING','VERIFIED','REJECTED'], 'store_status');
select enum_has_labels('public', 'product_status', array['ACTIVE','ARCHIVED'], 'product_status');
select enum_has_labels('public', 'srs_order_status', array['PLACED','CONFIRMED','DISPATCHED','DELIVERED','CANCELLED'], 'srs_order_status');
select enum_has_labels('public', 'notification_type',
  array['ACCOUNT_EVENT','LOW_STOCK','ORDER_STATUS','STORE_REGISTRATION','SYSTEM_MESSAGE'], 'notification_type');

-- Key columns / constraints
select col_not_null('public', 'stores', 'merchant_user_id', 'stores.merchant_user_id NOT NULL');
select col_not_null('public', 'products', 'store_id', 'products.store_id NOT NULL');
select col_not_null('public', 'products', 'category_id', 'products.category_id NOT NULL');
select col_is_null('public', 'order_items', 'product_id', 'order_items.product_id nullable (E-2)');
select is((select count(*)::int from pg_constraint where conname = 'products_sku_key'), 0, 'global SKU unique removed (E-1)');
select is((select pg_get_constraintdef(oid) from pg_constraint where conname = 'ux_products_store_sku'),
          'UNIQUE (store_id, sku)', 'SKU unique per store');
select is((select pg_get_constraintdef(oid) from pg_constraint where conname = 'order_items_product_id_fkey'),
          'FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL', 'order line FK is SET NULL');
select has_index('public', 'stores', 'ux_stores_merchant', 'one store per merchant index');
select has_index('public', 'wardrobes', 'ux_wardrobes_one_per_customer', 'one wardrobe per customer index');
select col_type_is('public', 'product_sizes', 'stock_quantity', 'integer', 'stock is integer');
select col_type_is('public', 'product_sizes', 'variant_price', 'numeric(10,2)', 'variant price numeric(10,2)');

-- Extensions (E-4)
select has_extension('pg_trgm', 'pg_trgm installed');
select has_extension('pg_cron', 'pg_cron installed');
select is((select count(*)::int from cron.job where jobname like 'stylinger_%'), 2, 'two retention jobs scheduled');

-- Policies: legacy ones gone, new ones TO authenticated only
select is((select count(*)::int from pg_policies where schemaname = 'public'
             and policyname in ('Users can update their own profile', 'Stores are publicly readable',
                                'Orders insertable by customer', 'Wardrobes manageable by customer')), 0,
          'legacy policies dropped (E-3)');
select is((select count(*)::int from pg_policies where schemaname = 'public' and roles <> '{authenticated}'), 0,
          'every public policy is TO authenticated');
select is((select count(*)::int from pg_policies where schemaname = 'storage'), 3, 'exactly 3 storage policies');
select is((select count(*)::int from pg_policies where schemaname = 'public' and (qual ~ 'is_admin\(\)' or with_check ~ 'is_admin\(\)')
             and tablename in ('wardrobes','wardrobe_items','products','product_sizes','product_images','orders','order_items','notifications')),
          0, 'no admin bypass on customer/merchant data (FR-165)');
select is((select count(*)::int from pg_policies where schemaname = 'public' and tablename in
             ('inventory','store_members','qr_codes','outfits','outfit_items','recommendations','recommendation_feedback',
              'addresses','style_preferences','body_profile','face_profile','color_profile','activity_logs')), 0,
          'legacy/out-of-scope tables have no policies (deny)');

-- Grants (E-7)
select is((select count(*)::int from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind in ('r','v')
             and (has_table_privilege('anon', c.oid, 'SELECT') or has_table_privilege('anon', c.oid, 'INSERT')
               or has_table_privilege('anon', c.oid, 'UPDATE') or has_table_privilege('anon', c.oid, 'DELETE'))), 0,
          'anon has no table privilege in public');
select is((select count(*)::int from unnest(array['inventory','store_members','qr_codes','outfits','outfit_items',
             'recommendations','recommendation_feedback','addresses','style_preferences','body_profile','face_profile',
             'color_profile','activity_logs']) t
           where has_table_privilege('authenticated', 'public.' || t, 'SELECT')), 0,
          'authenticated cannot read legacy tables');
select ok(not has_table_privilege('authenticated', 'public.products', 'INSERT'), 'no direct product insert grant');
select ok(not has_table_privilege('authenticated', 'public.orders', 'INSERT'), 'no order insert grant');
select ok(not has_table_privilege('authenticated', 'public.notifications', 'INSERT'), 'no notification insert grant');

-- Function hardening (advisor 0011 / 0028 / 0029)
select is((select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname in ('public','app_private') and p.prosecdef
              and not exists (select 1 from unnest(coalesce(p.proconfig,'{}')) c where c like 'search_path=%')), 0,
          'every SECURITY DEFINER function pins search_path');
select is((select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname in ('public','app_private') and p.prosecdef and has_function_privilege('anon', p.oid, 'EXECUTE')), 0,
          'anon cannot execute any SECURITY DEFINER function');
select is((select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.prosecdef and has_function_privilege('authenticated', p.oid, 'EXECUTE')
              and p.proname in ('is_admin','get_store_role','is_store_member','handle_new_user','rls_auto_enable',
                                'auth_login_status','auth_record_login_failure','auth_record_login_success')), 0,
          'legacy helpers, trigger fns and lockout fns not executable by authenticated (E-5)');
select ok(has_function_privilege('service_role', 'public.auth_record_login_failure(text)', 'EXECUTE'), 'service_role can record login failures');
select ok(has_table_privilege('service_role', 'public.profiles', 'SELECT, INSERT, UPDATE, DELETE')
          and has_table_privilege('service_role', 'public.product_sizes', 'SELECT, INSERT, UPDATE, DELETE')
          and has_table_privilege('service_role', 'public.orders', 'INSERT'),
          'service_role has full table privileges (025, needed on hosted projects)');
select ok(not has_function_privilege('authenticated', 'app_private.notify(uuid, public.notification_type, text, text)', 'EXECUTE'),
          'authenticated cannot call app_private.notify');
select is((select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname <> 'rls_auto_enable' and not exists
              (select 1 from unnest(coalesce(p.proconfig,'{}')) c where c like 'search_path=%')), 0,
          'every public function pins search_path (lint 0011)');
select has_trigger('auth', 'users', 'on_auth_user_created', 'signup trigger present');
select has_trigger('auth', 'users', 'tr_auth_email_confirmed', 'email-confirmed trigger present');
select ok(exists (select 1 from pg_event_trigger where evtname = 'ensure_rls'), 'ensure_rls event trigger (M-00)');

-- Storage buckets (SRS 3.3.3)
select results_eq(
  $$ select id, file_size_limit, allowed_mime_types from storage.buckets
      where id in ('product-images','store-logos','wardrobe-images') order by id $$,
  $$ values ('product-images'::text, 2097152::bigint, array['image/jpeg','image/png']::text[]),
            ('store-logos', 2097152, array['image/jpeg','image/png']),
            ('wardrobe-images', 2097152, array['image/jpeg','image/png']) $$,
  'in-scope buckets limited to 2 MB JPEG/PNG');
select is((select public from storage.buckets where id = 'wardrobe-images'), false, 'wardrobe-images is private');

-- Seed data
select is((select count(*)::int from public.categories), 8, '8 categories seeded');
select ok((select count(*) from public.outfit_rules) >= 9, 'outfit rules seeded');
select is((select count(*)::int from public.outfit_rules r where not exists
            (select 1 from public.outfit_rule_slots s where s.rule_id = r.id)), 0, 'every rule has slots');

select * from finish();
rollback;
