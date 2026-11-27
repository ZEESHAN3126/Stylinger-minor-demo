-- 023_down.sql: rollback of 023_m14_seed_reference_data
-- LOCAL / test databases only. Run in reverse order (024 -> 009) with psql. Not a migration.

delete from public.categories c
 where c.name in ('Top','Bottom','Dress','Outerwear','Footwear','Ethnic Wear','Activewear','Accessory')
   and not exists (select 1 from public.products p where p.category_id = c.id);
delete from public.outfit_rule_slots;
delete from public.outfit_rules;
delete from public.color_compatibility;
delete from public.color_neutrals;
