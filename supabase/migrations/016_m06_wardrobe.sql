-- 016_m06_wardrobe.sql  (plan M-06; D-09 part)
-- One default wardrobe per customer (SDD models WARDROBE_ITEM directly under USER), size column,
-- mandatory fields. Assumption G-5: name and category are mandatory; color, size and image optional.
-- Constraints are validated directly (no legacy wardrobe rows expected).
-- Rollback: supabase/rollback/016_down.sql

alter table public.wardrobe_items add column if not exists size text;

do $$ begin
  alter table public.wardrobe_items add constraint ck_wardrobe_items_mandatory
    check (length(btrim(coalesce(custom_item_name, ''))) > 0 and length(btrim(coalesce(category, ''))) > 0);
exception when duplicate_object then null; end $$;

create unique index if not exists ux_wardrobes_one_per_customer on public.wardrobes (customer_id);

-- Only customers own wardrobes.
create or replace function app_private.wardrobes_owner_is_customer()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.profiles p where p.id = new.customer_id and p.role = 'customer') then
    raise exception 'customer_id: only customers have a wardrobe' using errcode = '23514';
  end if;
  return new;
end $$;
revoke all on function app_private.wardrobes_owner_is_customer() from public, anon, authenticated;
drop trigger if exists tr_wardrobes_owner on public.wardrobes;
create trigger tr_wardrobes_owner before insert or update of customer_id on public.wardrobes
  for each row execute function app_private.wardrobes_owner_is_customer();

-- Backfill-safe: wardrobe for any existing customer that has none (one default wardrobe each).
insert into public.wardrobes (customer_id, name, is_default)
select p.id, 'My Wardrobe', true from public.profiles p
 where p.role = 'customer' and not exists (select 1 from public.wardrobes w where w.customer_id = p.id);

-- The caller's wardrobe id; creates it on first use (customer only).
create or replace function public.my_wardrobe_id()
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare v_id uuid;
begin
  if not app_private.is_customer() then perform app_private.deny('only customers have a wardrobe'); end if;
  select id into v_id from public.wardrobes where customer_id = auth.uid();
  if v_id is null then
    insert into public.wardrobes (customer_id, name, is_default) values (auth.uid(), 'My Wardrobe', true)
    on conflict (customer_id) do nothing returning id into v_id;
    if v_id is null then select id into v_id from public.wardrobes where customer_id = auth.uid(); end if;
  end if;
  return v_id;
end $$;
revoke all on function public.my_wardrobe_id() from public, anon;
grant execute on function public.my_wardrobe_id() to authenticated;
