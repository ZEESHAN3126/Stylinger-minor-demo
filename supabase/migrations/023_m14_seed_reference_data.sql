-- 023_m14_seed_reference_data.sql  (plan M-14; D-19; decision LD-4)
-- Reference data only (no personal data). Idempotent (ON CONFLICT DO NOTHING).
-- Assumptions: SRS Appendix B (category list) and TBD-006/007 (outfit labels, colour rule) are missing
-- (G-1, G-2, G-12, G-14). These values are a documented placeholder set; product and wardrobe categories
-- share the same names so outfit slots match both (G-14). Replace when the client confirms.
-- Rollback: supabase/rollback/023_down.sql

insert into public.categories (name) values
  ('Top'), ('Bottom'), ('Dress'), ('Outerwear'), ('Footwear'), ('Ethnic Wear'), ('Activewear'), ('Accessory')
on conflict (name) do nothing;

insert into public.color_neutrals (color) values
  ('black'), ('white'), ('grey'), ('gray'), ('beige'), ('navy'), ('cream'), ('denim'), ('brown'), ('khaki')
on conflict do nothing;

insert into public.color_compatibility (color_a, color_b) values
  ('blue', 'yellow'), ('blue', 'orange'), ('red', 'pink'), ('green', 'yellow'), ('purple', 'pink'),
  ('maroon', 'gold'), ('olive', 'mustard'), ('teal', 'coral')
on conflict do nothing;

with rules (name, label, slots) as (values
  ('Everyday Casual',  'Casual',  array['Top', 'Bottom', 'Footwear']),
  ('Casual Dress',     'Casual',  array['Dress', 'Footwear']),
  ('Office Formal',    'Formal',  array['Top', 'Bottom', 'Footwear']),
  ('Evening Party',    'Party',   array['Dress', 'Footwear', 'Accessory']),
  ('Festive Ethnic',   'Festive', array['Ethnic Wear', 'Footwear']),
  ('Gym Session',      'Sports',  array['Activewear', 'Footwear']),
  ('Summer Day',       'Summer',  array['Top', 'Bottom', 'Footwear']),
  ('Winter Layers',    'Winter',  array['Top', 'Outerwear', 'Bottom', 'Footwear']),
  ('Rainy Day',        'Rainy',   array['Top', 'Outerwear', 'Bottom', 'Footwear'])
), ins as (
  insert into public.outfit_rules (name, label)
  select r.name, r.label from rules r
  on conflict (name) do nothing
  returning id, name
)
insert into public.outfit_rule_slots (rule_id, slot_order, category)
select ins.id, s.ord, s.category
  from ins join rules r on r.name = ins.name
  cross join lateral unnest(r.slots) with ordinality as s(category, ord)
on conflict do nothing;
