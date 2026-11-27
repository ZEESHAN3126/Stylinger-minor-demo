# Target Schema (minor project): SDD ERD realised on Supabase

This is the **target** state after migrations M-01..M-13 (`supabase-migration-plan.md`). Legacy and out-of-scope tables stay in the database untouched, but app roles can't reach them (RLS deny).

```
auth.users 1─1 profiles(role customer|merchant|admin, must_change_password, failed_login_count, locked_until)
profiles(merchant) 1─1 stores(merchant_user_id UNIQUE, verification_status PENDING|VERIFIED|REJECTED, low_stock_threshold≥0 def 5)
stores 1─* products(store_id, sku, UNIQUE(store_id,sku), price>0 2dp, status ACTIVE|ARCHIVED, archived_at)
products 1─1..* product_sizes(size_value UNIQUE per product, stock_quantity int≥0, variant_price>0 2dp NULL)
products 1─* product_images
profiles(customer) 1─1 wardrobes(is_default) 1─* wardrobe_items(name, category, color, size, image_url)
outfit_rules 1─* outfit_rule_slots(category);  color_compatibility(color_a,color_b)   [read-only seed]
profiles(customer) 1─* orders *─1 stores;  orders 1─1..* order_items(product_name, sku, size, unit_price snapshot)
profiles 1─* notifications(type, title, body, is_read, created_at)
```

## Entity → table/column map

| SDD attribute | Table.column | Constraint |
|---|---|---|
| USER.user_id | profiles.id = auth.users.id | PK/FK cascade |
| USER.role | profiles.role (`user_role`) | immutable for app roles (guard trigger) |
| USER.full_name | profiles.first_name/last_name → generated `full_name` | |
| USER.email (unique) | auth.users.email, profiles.email UNIQUE | |
| USER.password_hash | auth.users.encrypted_password (bcrypt) | never readable by app |
| USER.email_verified | auth.users.email_confirmed_at | |
| USER.failed_login_count / locked_until / must_change_password | profiles.* | service-role writes only |
| STORE.store_id … submitted_at | stores.id, name, address, area, city, description, business_phone, opening_hours, tags, low_stock_threshold, verification_status, submitted_at (+reviewed_at, rejection_reason) | name/address/area/city non-empty; threshold ≥ 0; transitions per FR-168 |
| PRODUCT.* | products.id, store_id, sku, name, category_id→categories, description, color, image_ref/product_images, price (=base_price), status, archived_at | UNIQUE(store_id, sku); price > 0, 2 dp |
| PRODUCT_SIZE.* | product_sizes.* | UNIQUE(product_id, size_value); stock int ≥ 0; variant_price > 0 |
| total stock | view product_stock_totals | derived, never stored |
| WARDROBE_ITEM.* | wardrobe_items.custom_item_name, category, color, size, image_url (+ wardrobe_id→wardrobes.customer_id) | owner-only RLS |
| ORDER.* | orders.invoice_number (=order_number), created_at (=order_date), grand_total (=total_amount), srs_status, customer_id, store_id | read-only |
| ORDER_LINE.* | order_items.product_name, sku, size, unit_price | write-once snapshot; product_id SET NULL |
| NOTIFICATION.* | notifications.profile_id (=recipient), type, title+body (=content), is_read, created_at | inserts via definer functions only |
| PASSWORD_RESET_TOKEN | Supabase Auth recovery tokens | 30-min expiry (Auth setting) |

## Enumerations
`user_role` (existing): customer, merchant, admin ↔ SDD CUSTOMER, MERCHANT, ADMINISTRATOR. New: `store_status`, `product_status`, `srs_order_status`, `notification_type`, all exactly as in SDD Table 6.2. Availability (IN_STOCK/LOW_STOCK/OUT_OF_STOCK) is computed, not stored.

## Storage
| Bucket | Visibility | Path | Limit |
|---|---|---|---|
| product-images | public read | `{store_id}/{product_id}/{uuid}.{jpg,png}` | 2 MB, image/jpeg + image/png |
| wardrobe-images | private, owner | `{user_id}/{uuid}.{jpg,png}` | same |
| store-logos | public read | `{store_id}/logo.{jpg,png}` | same |

## Legacy / out of scope (unchanged, RLS-denied to app roles)
inventory, store_members, qr_codes, outfits, outfit_items, recommendations, recommendation_feedback, addresses, style_preferences, body_profile, face_profile, color_profile, activity_logs (the last may be reused for the approval audit if G-9 is accepted).
