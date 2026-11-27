-- 02_roles_auth.sql: role immutability, secure signup, lockout (SEC-01..03, FR-012, FR-150, FR-177)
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

select pg_temp.mk_user('10000000-0000-0000-0000-00000000000a', 'cust_a@example.test', '{"role":"customer","first_name":"Cust","last_name":"A"}');
select pg_temp.mk_user('20000000-0000-0000-0000-00000000000a', 'merch_a@example.test', '{"role":"merchant"}');
select pg_temp.mk_user('40000000-0000-0000-0000-000000000001', 'evil@example.test', '{"role":"admin"}');
select pg_temp.mk_user('40000000-0000-0000-0000-000000000002', 'garbage@example.test', '{"role":"superuser"}');
select pg_temp.mk_user('40000000-0000-0000-0000-000000000003', 'empty@example.test', '{}');
select pg_temp.mk_user('40000000-0000-0000-0000-000000000004', 'upper@example.test', '{"role":"MERCHANT"}');

-- SEC-02 secure signup
select is((select role::text from profiles where id = '40000000-0000-0000-0000-000000000001'), 'customer', 'SEC-02 signup role=admin -> customer');
select is((select role::text from profiles where id = '40000000-0000-0000-0000-000000000002'), 'customer', 'invalid role -> customer, signup not failed');
select is((select role::text from profiles where id = '40000000-0000-0000-0000-000000000003'), 'customer', 'no role -> customer');
select is((select role::text from profiles where id = '40000000-0000-0000-0000-000000000004'), 'merchant', 'role is case-insensitive');
select is((select role::text from profiles where id = '20000000-0000-0000-0000-00000000000a'), 'merchant', 'merchant signup keeps merchant');
select is((select full_name from profiles where id = '10000000-0000-0000-0000-00000000000a'), 'Cust A', 'full_name generated');
select is((select count(*)::int from wardrobes where customer_id = '10000000-0000-0000-0000-00000000000a'), 1, 'customer gets one default wardrobe');
select is((select count(*)::int from wardrobes where customer_id = '20000000-0000-0000-0000-00000000000a'), 0, 'merchant gets no wardrobe');
select is((select type::text from notifications where profile_id = '10000000-0000-0000-0000-00000000000a'), 'ACCOUNT_EVENT', 'welcome ACCOUNT_EVENT notification');

-- SEC-01 / SEC-03 role immutability through the API role
select pg_temp.login('10000000-0000-0000-0000-00000000000a');
select throws_ok($$ update profiles set role = 'admin' where id = '10000000-0000-0000-0000-00000000000a' $$,
                 '42501', null, 'SEC-01 customer cannot make themselves admin');
select throws_ok($$ update profiles set role = 'merchant' where id = auth.uid() $$, '42501', null, 'customer cannot become merchant');
select throws_ok($$ update profiles set email = 'x@example.test' where id = auth.uid() $$, '42501', null, 'email is protected');
select throws_ok($$ update profiles set failed_login_count = 3, locked_until = now() + interval '1 hour' where id = auth.uid() $$, '42501', null, 'lockout fields protected');
select throws_ok($$ update profiles set must_change_password = true where id = auth.uid() $$, '42501', null, 'must_change_password protected');
select lives_ok($$ update profiles set first_name = 'Customer' where id = auth.uid() $$, 'own names can be edited');
select is((select first_name from profiles where id = auth.uid()), 'Customer', 'name updated');
select is((select count(*)::int from profiles), 1, 'customer sees only own profile');
select throws_ok($$ insert into profiles (id, email, role) values (gen_random_uuid(), 'n@example.test', 'admin') $$,
                 '42501', null, 'profile insert denied');
select is_empty($$ update profiles set first_name = 'x' where id = '20000000-0000-0000-0000-00000000000a' returning id $$,
                'cannot update another user profile');
select throws_ok($$ select public.is_admin() $$, '42501', null, 'legacy is_admin() not executable');
select throws_ok($$ select public.auth_record_login_failure('cust_a@example.test') $$, '42501', null, 'lockout fn not callable by users');
reset role;

select pg_temp.login('20000000-0000-0000-0000-00000000000a');
select throws_ok($$ update profiles set role = 'customer' where id = auth.uid() $$, '42501', null, 'SEC-03 merchant cannot change role');
reset role;

-- anon: nothing
select pg_temp.login_anon();
select throws_ok($$ select count(*) from profiles $$, '42501', null, 'anon has no access to profiles');
reset role;

-- FR-177 admin created by operator (trusted), must change password
update profiles set role = 'admin', must_change_password = true where id = '40000000-0000-0000-0000-000000000003';
select pg_temp.login('40000000-0000-0000-0000-000000000003');
select ok((select must_change_password from profiles where id = auth.uid()), 'new admin must change password');
select lives_ok($$ select public.complete_password_change() $$, 'complete_password_change works');
select ok(not (select must_change_password from profiles where id = auth.uid()), 'flag cleared');
select throws_ok($$ update profiles set role = 'customer' where id = auth.uid() $$, '42501', null, 'admin cannot change own role through API');
reset role;

-- FR-150 lockout via service role
set local role service_role;
select is((select failed_login_count from public.auth_record_login_failure('cust_a@example.test')), 1, '1st failure counted');
select public.auth_record_login_failure('CUST_A@example.test') from generate_series(1, 3);
select ok((select locked_until is null from public.auth_login_status('cust_a@example.test')), 'not locked after 4');
select ok((select locked_until > now() + interval '14 minutes' from public.auth_record_login_failure('cust_a@example.test')), '5th failure locks 15 min');
select ok((select is_locked from public.auth_login_status('cust_a@example.test')), 'status reports locked');
select public.auth_record_login_success('10000000-0000-0000-0000-00000000000a');
select ok((select not is_locked and locked_until is null from public.auth_login_status('cust_a@example.test')), 'success resets lock');
select is((select failed_login_count from profiles where id = '10000000-0000-0000-0000-00000000000a'), 0, 'counter reset');
select is_empty($$ select * from public.auth_record_login_failure('nobody@example.test') $$, 'unknown e-mail: no row, no error');
reset role;
select ok(exists (select 1 from notifications where profile_id = '10000000-0000-0000-0000-00000000000a' and title like 'Account temporarily locked%'),
          'lockout ACCOUNT_EVENT notification');

select * from finish();
rollback;
