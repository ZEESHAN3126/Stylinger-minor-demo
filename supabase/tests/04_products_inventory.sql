-- 04_products_inventory.sql: store-owned products, sizes, stock, prices, catalog (INV-*, SEC-05/06/08, CAT-*, QR-*)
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
create function pg_temp.cat(p_name text) returns uuid language sql as $$ select id from public.categories where name = p_name $$;

select pg_temp.mk_user('10000000-0000-0000-0000-00000000000a', 'cust_a@example.test', '{"role":"customer"}');
select pg_temp.mk_user('20000000-0000-0000-0000-00000000000a', 'merch_a@example.test', '{"role":"merchant"}');
select pg_temp.mk_user('20000000-0000-0000-0000-00000000000b', 'merch_b@example.test', '{"role":"merchant"}');
select pg_temp.mk_user('20000000-0000-0000-0000-0000000000dd', 'merch_d@example.test', '{"role":"merchant"}');
select pg_temp.mk_user('30000000-0000-0000-0000-00000000000a', 'admin@example.test', '{"role":"merchant"}');
update profiles set role = 'admin' where id = '30000000-0000-0000-0000-00000000000a';
-- trusted fixture: store A VERIFIED, store B PENDING (G-7: may manage products), merchant D has no store
insert into stores (id, merchant_user_id, name, address, area, city) values
  ('5a000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-00000000000a', 'Store A', 'a', 'b', 'Vadodara'),
  ('5b000000-0000-0000-0000-00000000000b', '20000000-0000-0000-0000-00000000000b', 'Store B', 'a', 'b', 'Vadodara');
update stores set verification_status = 'VERIFIED' where id = '5a000000-0000-0000-0000-00000000000a';

-- ── merchant A creates products ──
select pg_temp.login('20000000-0000-0000-0000-00000000000a');
select lives_ok(format($q$ select merchant_save_product(null, 'TS-001', 'Linen Shirt', %L, 999.50,
  '[{"size_value":"S","stock_quantity":10},{"size_value":"M","stock_quantity":3,"variant_price":1099.00},{"size_value":"L","stock_quantity":0}]',
  'Cool shirt', 'White', null) $q$, pg_temp.cat('Top')), 'create product with 3 sizes');
select is((select count(*)::int from products), 1, 'merchant sees own product');
select is((select store_id from products), '5a000000-0000-0000-0000-00000000000a'::uuid, 'product bound to own store');
select results_eq($$ select total_stock, size_count from product_stock_totals $$, $$ values (13, 3) $$, 'INV-05 total = sum of sizes');
select results_eq($$ select size_value, effective_price(s) from product_sizes s order by size_value $$,
                  $$ values ('L'::text, 999.50::numeric), ('M', 1099.00), ('S', 999.50) $$, 'INV-03 effective price per size');

-- INV-02 / INV-03 price rules
select throws_ok(format($q$ select merchant_save_product(null, 'P0', 'X', %L, 0, '[{"size_value":"M","stock_quantity":1}]') $q$, pg_temp.cat('Top')),
                 '22023', 'price: must be greater than 0 with at most 2 decimal places', 'INV-02 price 0 rejected');
select throws_ok(format($q$ select merchant_save_product(null, 'P1', 'X', %L, -1, '[{"size_value":"M","stock_quantity":1}]') $q$, pg_temp.cat('Top')),
                 '22023', null, 'INV-02 price -1 rejected');
select throws_ok(format($q$ select merchant_save_product(null, 'P2', 'X', %L, 10.001, '[{"size_value":"M","stock_quantity":1}]') $q$, pg_temp.cat('Top')),
                 '22023', null, 'INV-02 price 10.001 rejected');
select lives_ok(format($q$ select merchant_save_product(null, 'P3', 'Belt', %L, 10.5, '[{"size_value":"Free","stock_quantity":20}]') $q$, pg_temp.cat('Accessory')),
                'INV-02 price 10.5 accepted');
select throws_ok(format($q$ select merchant_save_product(null, 'P4', 'X', %L, 10, '[{"size_value":"M","stock_quantity":1,"variant_price":0}]') $q$, pg_temp.cat('Top')),
                 '22023', 'variant_price: must be greater than 0 with at most 2 decimal places', 'INV-03 variant price 0 rejected');
select throws_ok(format($q$ select merchant_save_product(null, 'P5', 'X', %L, 10, '[{"size_value":"M","stock_quantity":1,"variant_price":"abc"}]') $q$, pg_temp.cat('Top')),
                 '22023', null, 'variant price non-number rejected');

-- INV-04 stock rules (FR-169)
select throws_ok(format($q$ select merchant_save_product(null, 'P6', 'X', %L, 10, '[{"size_value":"M","stock_quantity":-1}]') $q$, pg_temp.cat('Top')),
                 '22023', 'stock_quantity: must be a whole number of 0 or more', 'INV-04 stock -1 rejected');
select throws_ok(format($q$ select merchant_save_product(null, 'P7', 'X', %L, 10, '[{"size_value":"M","stock_quantity":1.5}]') $q$, pg_temp.cat('Top')),
                 '22023', 'stock_quantity: must be a whole number of 0 or more', 'INV-04 stock 1.5 rejected');
select throws_ok(format($q$ select merchant_save_product(null, 'P8', 'X', %L, 10, '[{"size_value":"M","stock_quantity":"abc"}]') $q$, pg_temp.cat('Top')),
                 '22023', 'stock_quantity: must be a whole number of 0 or more', 'INV-04 stock "abc" rejected');

-- INV-01 mandatory fields, INV-06 SKU, INV-07 size uniqueness
select throws_ok(format($q$ select merchant_save_product(null, 'P9', ' ', %L, 10, '[{"size_value":"M","stock_quantity":1}]') $q$, pg_temp.cat('Top')),
                 '22023', 'name: is required', 'INV-01 name required');
select throws_ok($q$ select merchant_save_product(null, 'P9', 'X', null, 10, '[{"size_value":"M","stock_quantity":1}]') $q$,
                 '22023', 'category: is required', 'INV-01 category required');
select throws_ok(format($q$ select merchant_save_product(null, '', 'X', %L, 10, '[{"size_value":"M","stock_quantity":1}]') $q$, pg_temp.cat('Top')),
                 '22023', 'sku: is required', 'INV-01 SKU required');
select throws_ok(format($q$ select merchant_save_product(null, 'P9', 'X', %L, 10, '[]') $q$, pg_temp.cat('Top')),
                 '22023', 'sizes: at least one size with its stock quantity is required', 'INV-01 at least one size');
select throws_ok(format($q$ select merchant_save_product(null, 'TS-001', 'Dup', %L, 10, '[{"size_value":"M","stock_quantity":1}]') $q$, pg_temp.cat('Top')),
                 '23505', 'sku: already used by another product in this store', 'INV-06 duplicate SKU in same store rejected');
select throws_ok(format($q$ select merchant_save_product(null, 'P10', 'X', %L, 10, '[{"size_value":"M","stock_quantity":1},{"size_value":"M","stock_quantity":2}]') $q$, pg_temp.cat('Top')),
                 '23505', null, 'INV-07 duplicate size rejected');

-- direct writes blocked (RPC-only path)
select throws_ok(format($q$ insert into products (store_id, sku, name, category_id, price) values (%L, 'D1', 'd', %L, 5) $q$,
                        '5a000000-0000-0000-0000-00000000000a', pg_temp.cat('Top')), '42501', null, 'no direct product insert');
select throws_ok($$ update product_sizes set stock_quantity = 99 $$, '42501', null, 'no direct size update');

-- stock updates (FR-111/169)
select is((select merchant_update_size_stock((select id from product_sizes where size_value = 'S'), '7')), 7, 'set stock');
select is((select merchant_update_size_stock((select id from product_sizes where size_value = 'S'), '-2', true)), 5, 'adjust stock by delta');
select throws_ok($$ select merchant_update_size_stock((select id from product_sizes where size_value = 'S'), '-6', true) $$,
                 '22023', 'stock_quantity: stock cannot go below zero', 'FR-169 cannot go below zero');
select throws_ok($$ select merchant_update_size_stock((select id from product_sizes where size_value = 'S'), '2.5') $$,
                 '22023', 'stock_quantity: must be a whole number', 'fractional stock rejected');
reset role;

-- INV-10 low-stock notifications (threshold 5): M created at 3 and L at 0 notify; S 10 -> 7 no; 7 -> 5 yes
select is((select count(*)::int from notifications where profile_id = '20000000-0000-0000-0000-00000000000a' and type = 'LOW_STOCK'),
          3, 'INV-10 LOW_STOCK for M(3), L(0) on create and S when it reached 5');

-- ids captured as postgres (RLS hides them from merchant B)
select set_config('t.a_product', (select id::text from products where store_id = '5a000000-0000-0000-0000-00000000000a' and sku = 'TS-001'), true);
select set_config('t.a_size', (select s.id::text from product_sizes s join products p on p.id = s.product_id where p.store_id = '5a000000-0000-0000-0000-00000000000a' and p.sku = 'TS-001' and s.size_value = 'S'), true);
select isnt(current_setting('t.a_product'), '', 'fixture ids captured');

-- ── merchant B (PENDING store) ──
select pg_temp.login('20000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from products), 0, 'merchant B cannot see A products');
select is((select count(*)::int from product_sizes), 0, 'merchant B cannot see A sizes');
select lives_ok(format($q$ select merchant_save_product(null, 'TS-001', 'Same SKU other store', %L, 500, '[{"size_value":"M","stock_quantity":9}]') $q$,
                pg_temp.cat('Top')), 'INV-06 same SKU in another store OK; G-7 pending store may manage products');
select throws_ok(format($q$ select merchant_save_product(%L, 'X', 'Takeover', %L, 1, '[{"size_value":"M","stock_quantity":1}]') $q$,
                 current_setting('t.a_product'), pg_temp.cat('Top')),
                 '42501', null, 'SEC-06 merchant B cannot modify A product');
select throws_ok(format($q$ select merchant_update_size_stock(%L, '1') $q$,
                 current_setting('t.a_size')),
                 '42501', null, 'merchant B cannot change A stock');
select throws_ok(format($q$ select merchant_archive_product(%L) $q$,
                 current_setting('t.a_product')),
                 '42501', null, 'merchant B cannot archive A product');
reset role;

select pg_temp.login('20000000-0000-0000-0000-0000000000dd');
select throws_ok(format($q$ select merchant_save_product(null, 'Z', 'Z', %L, 1, '[{"size_value":"M","stock_quantity":1}]') $q$, pg_temp.cat('Top')),
                 '42501', null, 'merchant without store cannot create products');
reset role;

-- ── admin and customer: no inventory access (SEC-05, FR-165) ──
select pg_temp.login('30000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from products), 0, 'SEC-05 admin sees no products');
select is((select count(*)::int from product_sizes), 0, 'SEC-05 admin sees no sizes');
select is((select count(*)::int from product_stock_totals), 0, 'admin sees no stock totals');
select throws_ok($$ select catalog_search() $$, '42501', null, 'admin cannot use the customer catalog');
reset role;

select pg_temp.login('10000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from products), 0, 'customer has no direct product access');
select throws_ok(format($q$ select merchant_save_product(null, 'C', 'C', %L, 1, '[{"size_value":"M","stock_quantity":1}]') $q$, pg_temp.cat('Top')),
                 '42501', null, 'customer cannot create products');
-- SEC-08 / CAT-02 catalog: verified store, active products only, no quantities
select is((select count(*)::int from catalog_search() c where c ->> 'store_name' in ('Store A', 'Store B')), 2, 'SEC-08 catalog lists only store A products (B is PENDING)');
select is((select count(*)::int from catalog_search('linen')), 1, 'search by name');
select is((select count(*)::int from catalog_search('ts-0')), 1, 'search by SKU');
select is((select count(*)::int from catalog_search(null, pg_temp.cat('Accessory'))), 1, 'filter by category');
select is((select count(*)::int from catalog_search('nothing-matches')), 0, 'CAT-03 no hits');
select ok((select bool_and(not (s ? 'stock_quantity')) from catalog_search() c, jsonb_array_elements(c -> 'sizes') s),
          'CAT-02 no stock_quantity in payload');
select ok(not exists (select 1 from catalog_search() c where c::text ~ 'stock_quantity|total_stock'), 'no quantity anywhere in payload');
select results_eq($$ select s ->> 'size_value', s ->> 'availability', (s ->> 'effective_price')::numeric
                       from catalog_product('5a000000-0000-0000-0000-00000000000a', 'TS-001') c, jsonb_array_elements(c -> 'sizes') s
                      order by 1 $$,
                  $$ values ('L', 'OUT_OF_STOCK', 999.50), ('M', 'LOW_STOCK', 1099.00), ('S', 'LOW_STOCK', 999.50) $$,
                  'CAT-01/02 availability labels and effective prices');
select is(catalog_product('5b000000-0000-0000-0000-00000000000b', 'TS-001'), null, 'product of PENDING store hidden');
-- QR (FR-058/059/160/166)
select is(resolve_qr('STYLINGER:PRODUCT:5a000000-0000-0000-0000-00000000000a:TS-001') ->> 'result', 'product', 'QR-01 product code');
select is(resolve_qr('STYLINGER:STORE:5a000000-0000-0000-0000-00000000000a') ->> 'result', 'store', 'QR-02 store code');
select is(resolve_qr('hello world') ->> 'result', 'not_recognized', 'QR-03 malformed');
select is(resolve_qr('STYLINGER:PRODUCT:not-a-uuid:X') ->> 'result', 'not_recognized', 'QR-03 bad uuid');
select is(resolve_qr('STYLINGER:PRODUCT:5a000000-0000-0000-0000-00000000000a:NOPE') ->> 'result', 'not_recognized', 'QR-03 unknown sku');
select is(resolve_qr('STYLINGER:STORE:5b000000-0000-0000-0000-00000000000b') ->> 'result', 'store_not_available', 'QR-04 pending store');
reset role;

-- INV-08 archive, INV-09 purge with order line preserved
select pg_temp.login('20000000-0000-0000-0000-00000000000a');
select lives_ok(format($q$ select merchant_archive_product(%L) $q$, (select id from public.products where sku = 'P3' and store_id = '5a000000-0000-0000-0000-00000000000a')),
                'INV-08 archive');
select throws_ok(format($q$ select merchant_save_product(%L, 'P3', 'Belt', %L, 10.5, '[{"size_value":"Free","stock_quantity":1}]') $q$,
                 (select id from public.products where sku = 'P3' and store_id = '5a000000-0000-0000-0000-00000000000a'), pg_temp.cat('Accessory')),
                 '23514', null, 'archived product cannot be edited');
reset role;
select pg_temp.login('10000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from catalog_search() c where c ->> 'store_name' in ('Store A', 'Store B')), 1, 'INV-08 archived product hidden from customers');
select is(resolve_qr('STYLINGER:PRODUCT:5a000000-0000-0000-0000-00000000000a:P3') ->> 'result', 'product_not_available', 'G-6 archived product QR');
reset role;

insert into orders (id, customer_id, store_id, invoice_number, subtotal, grand_total)
values ('0d000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-00000000000a', '5a000000-0000-0000-0000-00000000000a', 'INV-1', 10.5, 10.5);
insert into order_items (order_id, product_id, price, quantity, size)
values ('0d000000-0000-0000-0000-000000000001', (select id from products where sku = 'P3' and store_id = '5a000000-0000-0000-0000-00000000000a'), 10.5, 1, 'Free');
update products set archived_at = now() - interval '91 days' where sku = 'P3' and store_id = '5a000000-0000-0000-0000-00000000000a';
select is(app_private.purge_archived_products(), 1, 'INV-09 purge removes product archived > 90 days');
select results_eq($$ select product_id, product_name, sku, size, unit_price from order_items where order_id = '0d000000-0000-0000-0000-000000000001' $$,
                  $$ values (null::uuid, 'Belt'::text, 'P3'::text, 'Free'::text, 10.50::numeric) $$, 'FR-176 order line snapshot survives purge');
select is(app_private.purge_archived_products(), 0, 'recent archives are kept');

-- FR-112 deferred check: an active product without sizes cannot commit
select throws_ok($$ set constraints all immediate; delete from product_sizes where product_id = (select id from products where sku = 'TS-001' and store_id = '5a000000-0000-0000-0000-00000000000a') $$,
                 '23514', null, 'FR-112 active product keeps at least one size');

select * from finish();
rollback;
