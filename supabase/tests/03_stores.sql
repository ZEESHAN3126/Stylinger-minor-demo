-- 03_stores.sql: store ownership, approval workflow, visibility (FR-143/144/153..168, 172..174, SEC-09, ADM-*)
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
create function pg_temp.login_anon() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  perform set_config('role', 'anon', true);
end $$;

select pg_temp.mk_user('10000000-0000-0000-0000-00000000000a', 'cust_a@example.test', '{"role":"customer"}');
select pg_temp.mk_user('20000000-0000-0000-0000-00000000000a', 'merch_a@example.test', '{"role":"merchant"}');
select pg_temp.mk_user('20000000-0000-0000-0000-00000000000b', 'merch_b@example.test', '{"role":"merchant"}');
select pg_temp.mk_user('20000000-0000-0000-0000-0000000000ee', 'merch_u@example.test', '{"role":"merchant"}', false);
select pg_temp.mk_user('30000000-0000-0000-0000-00000000000a', 'admin@example.test', '{"role":"merchant"}');
update profiles set role = 'admin' where id = '30000000-0000-0000-0000-00000000000a';

-- Registration (FR-153)
select pg_temp.login('10000000-0000-0000-0000-00000000000a');
select throws_ok($$ select register_store('Shop', 'Addr', 'Area', 'City') $$, '42501', null, 'customer cannot register a store');
select throws_ok($$ insert into stores (name, address, area, city, merchant_user_id) values ('x','y','z','c', auth.uid()) $$,
                 '42501', null, 'no direct store insert');
reset role;

select pg_temp.login('20000000-0000-0000-0000-00000000000a');
select throws_ok($$ select register_store('', 'Addr', 'Area', 'City') $$, '22023', 'name: is required', 'name mandatory');
select throws_ok($$ select register_store('Shop', 'Addr', ' ', 'City') $$, '22023', 'area: is required', 'area mandatory');
select throws_ok($$ select register_store('Shop', 'Addr', 'Area', 'City', null, null, null, '{}', -1) $$, '22023', null, 'threshold >= 0');
select lives_ok($$ select register_store('Store A', '1 MG Road', 'Alkapuri', 'Vadodara', 'Menswear', '9999', '10-21', array['men']) $$, 'merchant registers store');
select throws_ok($$ select register_store('Second', 'Addr', 'Area', 'City') $$, '23505', null, 'only one store per merchant');
select is((select verification_status::text from stores where merchant_user_id = auth.uid()), 'PENDING', 'new store is PENDING');
select ok((select submitted_at is not null and low_stock_threshold = 5 from stores where merchant_user_id = auth.uid()), 'submitted_at set, threshold default 5');
select throws_ok($$ update stores set verification_status = 'VERIFIED' where merchant_user_id = auth.uid() $$, '42501', null, 'merchant cannot approve own store');
select throws_ok($$ update stores set merchant_user_id = '20000000-0000-0000-0000-00000000000b' $$, '42501', null, 'owner cannot be changed');
select throws_ok($$ select approve_store((select id from stores where merchant_user_id = auth.uid())) $$, '42501', null, 'merchant cannot call approve');
reset role;

select pg_temp.login('20000000-0000-0000-0000-00000000000b');
select lives_ok($$ select register_store('Store B', '2 Road', 'Fatehgunj', 'Vadodara') $$, 'merchant B registers');
select is_empty($$ update stores set name = 'hijack' where merchant_user_id = '20000000-0000-0000-0000-00000000000a' returning id $$,
                'merchant B cannot update merchant A store');
select is((select count(*)::int from stores), 1, 'merchant sees only own store');
reset role;

select pg_temp.login('20000000-0000-0000-0000-0000000000ee');
select lives_ok($$ select register_store('Store U', '3 Road', 'Sayajigunj', 'Vadodara') $$, 'unverified merchant can submit');
reset role;

-- ids captured as postgres (RLS would hide them from the acting user)
select set_config('t.store_u', (select id::text from stores where merchant_user_id = '20000000-0000-0000-0000-0000000000ee'), true);

-- Admin notifications only for e-mail-verified applications (FR-163, FR-172)
select is((select count(*)::int from notifications where profile_id = '30000000-0000-0000-0000-00000000000a' and type = 'STORE_REGISTRATION'),
          2, 'admin notified of 2 verified applications, not the unverified one');

-- Admin review (FR-155..158, 165, 168, 172)
select pg_temp.login('30000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from admin_list_store_applications() where store_name in ('Store A', 'Store B', 'Store B Fixed', 'Store U')), 2, 'admin list excludes unverified e-mail');
select is((select count(*)::int from stores where name like 'Store %'), 2, 'admin SELECT also excludes unverified e-mail');
select throws_ok($$ select approve_store((select s.id from stores s join profiles p on false limit 1)) $$, 'P0002', null, 'unknown store');
select throws_ok(format('select approve_store(%L)', current_setting('t.store_u')),
                 '42501', null, 'cannot approve before merchant e-mail verified');
select is_empty($$ update stores set name = 'Admin edit' where merchant_user_id = '20000000-0000-0000-0000-00000000000a' returning id $$,
                'admin cannot edit store details (FR-165)');
reset role;
-- admin UPDATE affects 0 rows rather than raising when the policy hides the row; check the name is unchanged
select is((select name from stores where merchant_user_id = '20000000-0000-0000-0000-00000000000a'), 'Store A', 'store A details unchanged');

select pg_temp.login('30000000-0000-0000-0000-00000000000a');
select lives_ok(format('select approve_store(%L)', (select id from public.stores where merchant_user_id = '20000000-0000-0000-0000-00000000000a')), 'approve A');
select lives_ok(format('select reject_store(%L, %L)', (select id from public.stores where merchant_user_id = '20000000-0000-0000-0000-00000000000b'), 'Missing GST'), 'reject B');
select throws_ok(format('select reject_store(%L)', (select id from public.stores where merchant_user_id = '20000000-0000-0000-0000-00000000000a')),
                 '23514', null, 'ADM-04 VERIFIED -> REJECTED not allowed');
select throws_ok(format('select approve_store(%L)', (select id from public.stores where merchant_user_id = '20000000-0000-0000-0000-00000000000b')),
                 '23514', null, 'ADM-04 REJECTED -> VERIFIED not allowed');
reset role;
select results_eq($$ select verification_status::text, verified from stores where merchant_user_id in
                     ('20000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-00000000000b') order by name $$,
                  $$ values ('VERIFIED', true), ('REJECTED', false) $$, 'statuses and legacy boolean in sync');
select ok((select reviewed_by = '30000000-0000-0000-0000-00000000000a' and reviewed_at is not null from stores
            where merchant_user_id = '20000000-0000-0000-0000-00000000000a'), 'reviewer recorded');
select ok(exists (select 1 from notifications where profile_id = '20000000-0000-0000-0000-00000000000b'
                   and type = 'STORE_REGISTRATION' and body like '%Missing GST%'), 'ADM-03 merchant notified of rejection with reason');
select throws_ok($$ update stores set verification_status = 'VERIFIED' where merchant_user_id = '20000000-0000-0000-0000-00000000000b' $$,
                 '23514', null, 'transition rule enforced even for trusted writes');

-- Visibility (FR-160, SEC-09)
select pg_temp.login('10000000-0000-0000-0000-00000000000a');
select results_eq($$ select name from stores where name like 'Store %' order by name $$, $$ values ('Store A'::text) $$, 'SEC-09 customer sees only VERIFIED stores');
select results_eq($$ select name from list_visible_stores() where name like 'Store %' $$, $$ values ('Store A'::text) $$, 'list_visible_stores = VERIFIED only');
select throws_ok($$ select approve_store(gen_random_uuid()) $$, '42501', null, 'customer cannot review');
reset role;
select pg_temp.login_anon();
select throws_ok($$ select count(*) from stores $$, '42501', null, 'SEC-09 anon has no store access');
select throws_ok($$ select * from list_visible_stores() $$, '42501', null, 'anon cannot call catalog');
reset role;

-- Resubmission (FR-162/163) and re-verification (FR-164/174)
select pg_temp.login('20000000-0000-0000-0000-00000000000b');
select lives_ok($$ update stores set name = 'Store B Fixed' where merchant_user_id = auth.uid() $$, 'rejected merchant edits details');
select is((select verification_status::text from stores where merchant_user_id = auth.uid()), 'REJECTED', 'still REJECTED until resubmitted');
select lives_ok($$ select resubmit_store() $$, 'ADM-05 resubmit');
select is((select verification_status::text from stores where merchant_user_id = auth.uid()), 'PENDING', 'resubmitted -> PENDING');
select throws_ok($$ select resubmit_store() $$, '23514', null, 'cannot resubmit a PENDING store');
reset role;
select ok(exists (select 1 from notifications where profile_id = '30000000-0000-0000-0000-00000000000a' and title = 'Store application resubmitted'),
          'admin notified of resubmission');

select pg_temp.login('20000000-0000-0000-0000-00000000000a');
select lives_ok($$ update stores set description = 'New', business_phone = '1', opening_hours = '9-9', tags = array['x'], low_stock_threshold = 3
                    where merchant_user_id = auth.uid() $$, 'ADM-07 edit non-key fields');
select is((select verification_status::text from stores where merchant_user_id = auth.uid()), 'VERIFIED', 'ADM-07 stays VERIFIED');
select throws_ok($$ update stores set low_stock_threshold = -1 where merchant_user_id = auth.uid() $$, '23514', null, 'FR-144 threshold >= 0');
select throws_ok($$ update stores set city = '' where merchant_user_id = auth.uid() $$, '23514', null, 'FR-144 city not empty');
select lives_ok($$ update stores set city = 'Anand' where merchant_user_id = auth.uid() $$, 'ADM-06 change city');
select is((select verification_status::text from stores where merchant_user_id = auth.uid()), 'PENDING', 'ADM-06 back to PENDING');
reset role;
select ok(exists (select 1 from notifications where profile_id = '20000000-0000-0000-0000-00000000000a' and title = 'Store needs re-verification'),
          'FR-174 merchant notified');
select ok(exists (select 1 from notifications where profile_id = '30000000-0000-0000-0000-00000000000a' and title = 'Store needs re-verification'),
          'FR-163 admin notified');
select pg_temp.login('10000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from stores where name like 'Store %'), 0, 'customer no longer sees re-verifying store');
reset role;

-- Unverified merchant confirms e-mail -> application becomes reviewable (FR-172)
update auth.users set email_confirmed_at = now() where id = '20000000-0000-0000-0000-0000000000ee';
select ok(exists (select 1 from notifications where profile_id = '30000000-0000-0000-0000-00000000000a' and body like 'Store "Store U"%'),
          'admin notified once merchant e-mail verified');
select pg_temp.login('30000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from admin_list_store_applications('PENDING') where store_name in ('Store A', 'Store B', 'Store B Fixed', 'Store U')), 3, 'filter by status (FR-155)');
reset role;

-- Owner must be a merchant
select throws_ok($$ insert into stores (name, address, area, city, merchant_user_id) values ('C','a','b','c','10000000-0000-0000-0000-00000000000a') $$,
                 '23514', null, 'store owner must be a merchant');

select * from finish();
rollback;
