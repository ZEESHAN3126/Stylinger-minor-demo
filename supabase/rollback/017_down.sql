-- 017_down.sql: rollback of 017_m07_outfit_rules
-- LOCAL / test databases only. Run in reverse order (024 -> 009) with psql. Not a migration.

drop function if exists public.suggest_outfits(text);
drop function if exists public.outfit_labels();
drop function if exists public.colors_compatible(text, text);
drop table if exists public.outfit_rule_slots;
drop table if exists public.outfit_rules;
drop table if exists public.color_compatibility;
drop table if exists public.color_neutrals;
