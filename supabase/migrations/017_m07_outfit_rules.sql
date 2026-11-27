-- 017_m07_outfit_rules.sql  (plan M-07; D-10)
-- System-defined outfit rules (read-only for users) and the transient rule-based suggestion
-- function (FR-033..042, FR-170, FR-175). Nothing is ever written by suggest_outfits.
-- Assumptions: G-12 rules are stored as seeded rows (023). G-2 colour rule: two colours are compatible
-- when either is missing, either is neutral, they are equal (case-insensitive), or the pair is listed
-- in color_compatibility (symmetric). G-14 categories match case-insensitively as free text.
-- Legacy outfits/outfit_items stay untouched and are denied in 019.
-- Rollback: supabase/rollback/017_down.sql

create table if not exists public.outfit_rules (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) > 0),
  label text not null check (length(btrim(label)) > 0),     -- exactly one occasion/weather label (FR-037)
  active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint ux_outfit_rules_name unique (name)
);
create table if not exists public.outfit_rule_slots (
  rule_id uuid not null references public.outfit_rules (id) on delete cascade,
  slot_order int not null check (slot_order > 0),
  category text not null check (length(btrim(category)) > 0),
  primary key (rule_id, slot_order)
);
create table if not exists public.color_neutrals (
  color text primary key check (color = lower(btrim(color)))
);
create table if not exists public.color_compatibility (
  color_a text not null check (color_a = lower(btrim(color_a))),
  color_b text not null check (color_b = lower(btrim(color_b))),
  primary key (color_a, color_b)
);
alter table public.outfit_rules enable row level security;
alter table public.outfit_rule_slots enable row level security;
alter table public.color_neutrals enable row level security;
alter table public.color_compatibility enable row level security;
create index if not exists ix_outfit_rules_label on public.outfit_rules (lower(label)) where active;

create or replace function public.colors_compatible(p_a text, p_b text)
returns boolean
language sql stable set search_path = ''
as $$
  select case
    when nullif(btrim(p_a), '') is null or nullif(btrim(p_b), '') is null then true
    when lower(btrim(p_a)) = lower(btrim(p_b)) then true
    when exists (select 1 from public.color_neutrals n where n.color in (lower(btrim(p_a)), lower(btrim(p_b)))) then true
    else exists (select 1 from public.color_compatibility c
                  where (c.color_a = lower(btrim(p_a)) and c.color_b = lower(btrim(p_b)))
                     or (c.color_a = lower(btrim(p_b)) and c.color_b = lower(btrim(p_a))))
  end
$$;

-- Labels a customer can choose from (FR-033).
create or replace function public.outfit_labels()
returns setof text
language sql stable set search_path = ''
as $$ select distinct r.label from public.outfit_rules r where r.active order by 1 $$;

-- Transient suggestions (FR-042). SECURITY INVOKER: RLS limits items to the caller's own wardrobe.
-- Returns one row per qualifying combination, capped at 50 (NFR-001). Empty result => FR-040 message.
create or replace function public.suggest_outfits(p_label text)
returns table (rule_name text, label text, items jsonb, match_score int)
language plpgsql stable set search_path = ''
as $$
begin
  if not app_private.is_customer() then perform app_private.deny('outfit suggestions are for customers'); end if;
  if nullif(btrim(p_label), '') is null then raise exception 'label: is required' using errcode = '22023'; end if;

  return query
  with recursive
  rules as (
    select r.id, r.name, r.label, max(s.slot_order) as last_slot, count(*)::int as slot_count
      from public.outfit_rules r join public.outfit_rule_slots s on s.rule_id = r.id
     where r.active and lower(btrim(r.label)) = lower(btrim(p_label))
     group by r.id, r.name, r.label
  ),
  my_items as (
    select wi.id, wi.custom_item_name, lower(btrim(wi.category)) as cat, wi.category, wi.color, wi.size, wi.image_url
      from public.wardrobe_items wi
      join public.wardrobes w on w.id = wi.wardrobe_id
     where w.customer_id = auth.uid()
  ),
  slots as (
    select s.rule_id, s.slot_order, s.category, lower(btrim(s.category)) as cat,
           row_number() over (partition by s.rule_id order by s.slot_order) as pos
      from public.outfit_rule_slots s join rules r on r.id = s.rule_id
  ),
  combo (rule_id, pos, item_ids, colors, items) as (
    select sl.rule_id, sl.pos, array[i.id], array[i.color],
           jsonb_build_array(jsonb_build_object('slot', sl.category, 'item_id', i.id, 'name', i.custom_item_name,
             'category', i.category, 'color', i.color, 'size', i.size, 'image_url', i.image_url))
      from slots sl join my_items i on i.cat = sl.cat
     where sl.pos = 1
    union all
    select c.rule_id, sl.pos, c.item_ids || i.id, c.colors || i.color,
           c.items || jsonb_build_object('slot', sl.category, 'item_id', i.id, 'name', i.custom_item_name,
             'category', i.category, 'color', i.color, 'size', i.size, 'image_url', i.image_url)
      from combo c
      join slots sl on sl.rule_id = c.rule_id and sl.pos = c.pos + 1
      join my_items i on i.cat = sl.cat and i.id <> all (c.item_ids)
     where not exists (select 1 from unnest(c.colors) as prev(color)
                        where not public.colors_compatible(prev.color, i.color))
  )
  select r.name, r.label, c.items, r.slot_count + 2     -- FR-038 (Could): slots + colour + label
    from combo c join rules r on r.id = c.rule_id
   where c.pos = r.slot_count                             -- FR-175: every slot filled
   order by r.name
   limit 50;
end $$;

revoke all on function public.colors_compatible(text, text) from public, anon;
revoke all on function public.outfit_labels() from public, anon;
revoke all on function public.suggest_outfits(text) from public, anon;
grant execute on function public.colors_compatible(text, text) to authenticated;
grant execute on function public.outfit_labels() to authenticated;
grant execute on function public.suggest_outfits(text) to authenticated;
