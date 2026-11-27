-- 06_orders_notifications_storage.sql: read-only orders, snapshots, notifications, storage paths
-- (SEC-07, SEC-10..12, ORD-01..03, NOT-01, FR-176)
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

create function pg_temp.mk_user(p_id uuid, p_email text, p_meta jsonb, p_confirmed boolean default true)
returns uuid language sql as $$
  insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at, aud, role, instance_id)
  values (p_id, p_email, p_meta, case when p_confirmed then now() end, 'authenticated', 'authenticated',
          '00000000-0000-0000-0000-000000000000') returning id $$;
create function pg_temp.login(p_id uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end $$;

select pg_temp.mk_user('10000000-0000-0000-0000-00000000000a', 'cust_a@example.test', '{"role":"customer"}');
select pg_temp.mk_user('10000000-0000-0000-0000-00000000000b', 'cust_b@example.test', '{"role":"customer"}');
select pg_temp.mk_user('20000000-0000-0000-0000-00000000000a', 'merch_a@example.test', '{"role":"merchant"}');
select pg_temp.mk_user('20000000-0000-0000-0000-00000000000b', 'merch_b@example.test', '{"role":"merchant"}');
select pg_temp.mk_user('30000000-0000-0000-0000-00000000000a', 'admin@example.test', '{"role":"merchant"}');
update profiles set role = 'admin' where id = '30000000-0000-0000-0000-00000000000a';
insert into stores (id, merchant_user_id, name, address, area, city) values
  ('5a000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-00000000000a', 'Store A', 'a', 'b', 'c'),
  ('5b000000-0000-0000-0000-00000000000b', '20000000-0000-0000-0000-00000000000b', 'Store B', 'a', 'b', 'c');
update stores set verification_status = 'VERIFIED';
insert into products (id, store_id, sku, name, category_id, price) values
  ('9a000000-0000-0000-0000-000000000001', '5a000000-0000-0000-0000-00000000000a', 'SKU-1', 'Kurta',
   (select id from categories where name = 'Ethnic Wear'), 1500);
insert into product_sizes (product_id, size_value, stock_quantity) values ('9a000000-0000-0000-0000-000000000001', 'M', 10);

-- Order import (service role = order data source, G-10)
set local role service_role;
select lives_ok($$
  insert into orders (id, customer_id, store_id, invoice_number, subtotal, grand_total) values
    ('0d000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-00000000000a', '5a000000-0000-0000-0000-00000000000a', 'ORD-1', 1500, 1500),
    ('0d000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-00000000000b', '5b000000-0000-0000-0000-00000000000b', 'ORD-2', 100, 100);
  insert into order_items (order_id, product_id, price, quantity, size) values
    ('0d000000-0000-0000-0000-000000000001', '9a000000-0000-0000-0000-000000000001', 1500, 1, 'M');
  insert into order_items (order_id, product_id, product_name, sku, size, unit_price, price, quantity) values
    ('0d000000-0000-0000-0000-000000000002', null, 'Legacy item', 'OLD-1', null, 100, 100, 1);
$$, 'service role imports orders');
reset role;
select results_eq($$ select product_name, sku, unit_price from order_items where order_id = '0d000000-0000-0000-0000-000000000001' $$,
                  $$ values ('Kurta'::text, 'SKU-1'::text, 1500.00::numeric) $$, 'FR-176 snapshot filled from product');
select is((select srs_status::text from orders where id = '0d000000-0000-0000-0000-000000000001'), 'PLACED', 'default SRS status');

-- snapshot is write-once even for trusted code; product changes do not touch it
update products set name = 'Renamed Kurta', price = 1800 where id = '9a000000-0000-0000-0000-000000000001';
select is((select product_name from order_items where order_id = '0d000000-0000-0000-0000-000000000001'), 'Kurta', 'renaming product keeps snapshot');
select throws_ok($$ update order_items set unit_price = 1 where order_id = '0d000000-0000-0000-0000-000000000001' $$,
                 '42501', 'order lines are immutable once recorded', 'snapshot immutable');

-- ORD-01/02: scoped reads; SEC-10 writes denied
select pg_temp.login('10000000-0000-0000-0000-00000000000a');
select results_eq($$ select invoice_number from orders $$, $$ values ('ORD-1'::text) $$, 'ORD-01 customer sees own orders only');
select is((select count(*)::int from order_items), 1, 'customer sees own order lines only');
select throws_ok($$ insert into orders (customer_id, store_id, invoice_number, subtotal, grand_total)
                    values (auth.uid(), '5a000000-0000-0000-0000-00000000000a', 'X', 1, 1) $$, '42501', null, 'SEC-10 customer cannot insert orders');
select throws_ok($$ update orders set srs_status = 'DELIVERED' $$, '42501', null, 'SEC-10 customer cannot update orders');
select throws_ok($$ insert into order_items (order_id, price, quantity) values ('0d000000-0000-0000-0000-000000000001', 1, 1) $$,
                 '42501', null, 'SEC-10 customer cannot insert order lines');
reset role;
select pg_temp.login('20000000-0000-0000-0000-00000000000a');
select results_eq($$ select invoice_number from orders $$, $$ values ('ORD-1'::text) $$, 'ORD-02 merchant sees own store orders only');
select throws_ok($$ update orders set srs_status = 'CONFIRMED' $$, '42501', null, 'SEC-10 merchant cannot update orders');
select throws_ok($$ delete from orders $$, '42501', null, 'merchant cannot delete orders');
reset role;
select pg_temp.login('30000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from orders), 0, 'admin sees no orders (FR-165)');
reset role;
-- trusted code itself cannot write orders through the API role either
set local role service_role;
select lives_ok($$ update orders set srs_status = 'CONFIRMED' where id = '0d000000-0000-0000-0000-000000000001' $$, 'source updates status');
reset role;
select ok(exists (select 1 from notifications where profile_id = '10000000-0000-0000-0000-00000000000a' and type = 'ORDER_STATUS'),
          'ORDER_STATUS notification to the customer (G-17)');
select throws_ok($$ update orders set srs_status = 'Unknown' $$, '22P02', null, 'ORD-03 only the 5 SRS statuses');

-- Notifications (SEC-11/12, NOT-01, FR-083)
select app_private.notify('10000000-0000-0000-0000-00000000000b', 'SYSTEM_MESSAGE', 'Private', 'for cust_b');
select pg_temp.login('10000000-0000-0000-0000-00000000000a');
select ok((select bool_and(profile_id = auth.uid()) from notifications), 'SEC-11 customer reads only own notifications');
select is((select count(*)::int from notifications where title = 'Private'), 0, 'SEC-11 cannot see cust_b notification');
select throws_ok($$ insert into notifications (profile_id, title, body) values (auth.uid(), 'fake', 'x') $$, '42501', null,
                 'SEC-12 user cannot insert notifications');
select throws_ok($$ select app_private.notify(auth.uid(), 'SYSTEM_MESSAGE', 'x', 'y') $$, '42501', null, 'user cannot call notify()');
select lives_ok($$ update notifications set is_read = true $$, 'NOT-01 mark as read');
select ok((select bool_and(is_read) from notifications), 'all own notifications read');
select throws_ok($$ update notifications set title = 'changed' $$, '42501', null, 'only is_read can change');
select throws_ok($$ update notifications set type = 'LOW_STOCK' $$, '42501', null, 'type cannot change');
select throws_ok($$ delete from notifications $$, '42501', null, 'user cannot delete notifications');
reset role;
select pg_temp.login('30000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from notifications where profile_id <> auth.uid()), 0, 'SEC-11 admin reads only own notifications');
reset role;
-- retention (OR-007)
update notifications set created_at = now() - interval '91 days' where title = 'Private';
select is(app_private.purge_old_notifications(), 1, 'notifications older than 90 days purged');

-- Storage path ownership (SEC-07, NFR-022) -- RLS on storage.objects
select pg_temp.login('20000000-0000-0000-0000-00000000000a');
select lives_ok($$ insert into storage.objects (bucket_id, name, owner_id)
                   values ('product-images', '5a000000-0000-0000-0000-00000000000a/9a000000-0000-0000-0000-000000000001/front.jpg', auth.uid()::text) $$,
                'merchant uploads into own store/product path');
select lives_ok($$ insert into storage.objects (bucket_id, name, owner_id) values ('store-logos', '5a000000-0000-0000-0000-00000000000a/logo.png', auth.uid()::text) $$,
                'merchant uploads own store logo');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('product-images', '5a000000-0000-0000-0000-00000000000a/not-a-product/x.jpg') $$,
                 '42501', null, 'path must name one of own products');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('wardrobe-images', auth.uid()::text || '/x.jpg') $$,
                 '42501', null, 'merchant cannot use wardrobe-images');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('avatars', auth.uid()::text || '/x.jpg') $$,
                 '42501', null, 'legacy avatars bucket denied');
reset role;
select pg_temp.login('20000000-0000-0000-0000-00000000000b');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('product-images', '5a000000-0000-0000-0000-00000000000a/9a000000-0000-0000-0000-000000000001/evil.jpg') $$,
                 '42501', null, 'SEC-07 merchant B cannot upload into merchant A path');
select is((select count(*)::int from storage.objects), 0, 'merchant B cannot see (so cannot delete) A images');
select is_empty($$ update storage.objects set name = name || 'x' where bucket_id = 'store-logos' returning id $$, 'merchant B cannot overwrite A logo');
reset role;
select pg_temp.login('10000000-0000-0000-0000-00000000000a');
select lives_ok($$ insert into storage.objects (bucket_id, name, owner_id) values ('wardrobe-images', auth.uid()::text || '/tee.png', auth.uid()::text) $$,
                'customer uploads into own wardrobe folder');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('wardrobe-images', '10000000-0000-0000-0000-00000000000b/x.png') $$,
                 '42501', null, 'customer cannot upload into another folder');
reset role;
select pg_temp.login('10000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from storage.objects where bucket_id = 'wardrobe-images'), 0, 'cust_b cannot see cust_a wardrobe images');
reset role;
select pg_temp.login('30000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from storage.objects), 0, 'admin cannot read any stored image (FR-165)');
reset role;

select * from finish();
rollback;
