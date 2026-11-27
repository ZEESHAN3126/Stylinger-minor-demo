-- 05_wardrobe_outfits.sql: wardrobe isolation and transient rule-based outfits (SEC-04/05, CUS-*, OUT-01..06)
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
select pg_temp.mk_user('30000000-0000-0000-0000-00000000000a', 'admin@example.test', '{"role":"merchant"}');
update profiles set role = 'admin' where id = '30000000-0000-0000-0000-00000000000a';

-- cust_a builds a wardrobe
select pg_temp.login('10000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from wardrobe_items), 0, 'CUS-02 empty wardrobe (UI shows "Your wardrobe is empty")');
select is(my_wardrobe_id(), (select id from wardrobes where customer_id = auth.uid()), 'my_wardrobe_id returns the default wardrobe');
select throws_ok($$ insert into wardrobes (customer_id) values (auth.uid()) $$, '23505', null, 'only one wardrobe per customer');
select lives_ok($$
  insert into wardrobe_items (wardrobe_id, custom_item_name, category, color, size) values
    (my_wardrobe_id(), 'White tee',     'Top',      'white', 'M'),
    (my_wardrobe_id(), 'Red polo',      'top',      'red',   'M'),
    (my_wardrobe_id(), 'Blue jeans',    'Bottom',   'blue',  '32'),
    (my_wardrobe_id(), 'Green chinos',  'Bottom',   'green', '32'),
    (my_wardrobe_id(), 'Black sneakers','Footwear', 'black', '9')
$$, 'CUS-03 add items');
select throws_ok($$ insert into wardrobe_items (wardrobe_id, custom_item_name, category) values (my_wardrobe_id(), '', 'Top') $$,
                 '23514', null, 'G-5 name mandatory');
select throws_ok($$ insert into wardrobe_items (wardrobe_id, custom_item_name, category) values (my_wardrobe_id(), 'x', null) $$,
                 '23514', null, 'G-5 category mandatory');
select lives_ok($$ update wardrobe_items set size = 'L' where custom_item_name = 'White tee' $$, 'CUS-03 edit item');
reset role;

-- cust_b: isolation (SEC-04)
select pg_temp.login('10000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from wardrobe_items), 0, 'SEC-04 cust_b cannot read cust_a items');
select is((select count(*)::int from wardrobes), 1, 'cust_b sees only own wardrobe');
select throws_ok(format($q$ insert into wardrobe_items (wardrobe_id, custom_item_name, category) values (%L, 'x', 'Top') $q$,
                 (select id from public.wardrobes where customer_id = '10000000-0000-0000-0000-00000000000a')),
                 '42501', null, 'cust_b cannot insert into cust_a wardrobe');
select is_empty($$ delete from wardrobe_items returning id $$, 'cust_b cannot delete cust_a items');
select is_empty($$ update wardrobes set name = 'x' where customer_id = '10000000-0000-0000-0000-00000000000a' returning id $$,
                'cust_b cannot rename cust_a wardrobe');
select is((select count(*)::int from suggest_outfits('Casual')), 0, 'OUT-03 empty wardrobe -> no suggestion (FR-040 message)');
reset role;

-- admin and merchant: no wardrobe access (SEC-05, FR-165)
select pg_temp.login('30000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from wardrobe_items), 0, 'SEC-05 admin sees no wardrobe items');
select is((select count(*)::int from wardrobes), 0, 'admin sees no wardrobes');
select throws_ok($$ select * from suggest_outfits('Casual') $$, '42501', null, 'OUT-06 admin cannot get suggestions');
reset role;
select pg_temp.login('20000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from wardrobe_items), 0, 'merchant sees no wardrobe items');
select throws_ok($$ select my_wardrobe_id() $$, '42501', null, 'merchant has no wardrobe');
select throws_ok($$ select * from suggest_outfits('Casual') $$, '42501', null, 'OUT-06 merchant cannot get suggestions');
reset role;
select throws_ok($$ insert into wardrobes (customer_id) values ('20000000-0000-0000-0000-00000000000a') $$, '23514', null,
                 'a merchant cannot own a wardrobe');

-- Outfit suggestions (FR-042, FR-175): Casual = Top + Bottom + Footwear
select pg_temp.login('10000000-0000-0000-0000-00000000000a');
-- tops {white, red} x bottoms {blue, green} x footwear {black}; red+blue and red+green are not compatible,
-- white/black are neutral. Expected: white+blue, white+green => 2.
select is((select count(*)::int from suggest_outfits('Casual')), 2, 'OUT-01 one suggestion per compatible combination');
select is((select count(*)::int from suggest_outfits('casual')), 2, 'label match is case-insensitive');
select ok((select bool_and(jsonb_array_length(items) = 3 and label = 'Casual' and rule_name = 'Everyday Casual')
             from suggest_outfits('Casual')), 'FR-035/036/037 name, 3 slot items, one label');
select ok(not exists (select 1 from suggest_outfits('Casual') s, jsonb_array_elements(s.items) i where i ->> 'name' = 'Red polo'),
          'OUT-04 colour-incompatible pair excluded');
select is((select count(*)::int from suggest_outfits('Winter')), 0, 'OUT-02 rule with an unfillable slot (Outerwear) not suggested');
select is((select count(*)::int from suggest_outfits('Formal')), 2, 'another label uses its own rules');
select throws_ok($$ select * from suggest_outfits('  ') $$, '22023', null, 'label required');
select ok((select count(*) from outfit_labels()) >= 5, 'labels available for the picker (FR-033)');
reset role;
select is((select count(*)::int from outfits) + (select count(*)::int from outfit_items) + (select count(*)::int from recommendations), 0,
          'OUT-05 suggestions are never persisted');
select ok((select provolatile = 's' and not prosecdef from pg_proc where proname = 'suggest_outfits'),
          'suggest_outfits is STABLE and SECURITY INVOKER');

-- remove item (CUS-03)
select pg_temp.login('10000000-0000-0000-0000-00000000000a');
select lives_ok($$ delete from wardrobe_items where custom_item_name = 'Green chinos' $$, 'remove item');
select is((select count(*)::int from suggest_outfits('Casual')), 1, 'suggestions follow the current wardrobe');
-- outfit reference data is read-only
select throws_ok($$ insert into outfit_rules (name, label) values ('x', 'y') $$, '42501', null, 'outfit rules are read-only');
select throws_ok($$ insert into categories (name) values ('x') $$, '42501', null, 'categories are read-only');
-- legacy tables denied
select throws_ok($$ select count(*) from outfits $$, '42501', null, 'legacy outfits denied');
select throws_ok($$ select count(*) from body_profile $$, '42501', null, 'biometric legacy table denied');
reset role;

select * from finish();
rollback;
