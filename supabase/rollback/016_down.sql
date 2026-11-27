-- 016_down.sql: rollback of 016_m06_wardrobe
-- LOCAL / test databases only. Run in reverse order (024 -> 009) with psql. Not a migration.

-- Default wardrobes created by 012/016 are kept (valid rows of the legacy schema too).
drop function if exists public.my_wardrobe_id();
drop trigger if exists tr_wardrobes_owner on public.wardrobes;
drop function if exists app_private.wardrobes_owner_is_customer();
drop index if exists public.ux_wardrobes_one_per_customer;
alter table public.wardrobe_items drop constraint if exists ck_wardrobe_items_mandatory;
alter table public.wardrobe_items drop column if exists size;
