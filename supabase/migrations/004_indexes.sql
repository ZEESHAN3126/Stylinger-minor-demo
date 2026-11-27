-- 004_indexes.sql
-- Create indexes for query performance optimization across foreign keys and frequent lookups

-- Profiles & Staffing
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_store_members_store_id ON public.store_members(store_id);
CREATE INDEX IF NOT EXISTS idx_store_members_profile_id ON public.store_members(profile_id);
CREATE INDEX IF NOT EXISTS idx_addresses_profile_id ON public.addresses(profile_id);

-- Products & Catalog
CREATE INDEX IF NOT EXISTS idx_products_category_id ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_product_images_product_id ON public.product_images(product_id);
CREATE INDEX IF NOT EXISTS idx_product_images_is_primary ON public.product_images(is_primary);

-- Inventory & Stores
CREATE INDEX IF NOT EXISTS idx_inventory_store_id ON public.inventory(store_id);
CREATE INDEX IF NOT EXISTS idx_inventory_product_id ON public.inventory(product_id);
CREATE INDEX IF NOT EXISTS idx_stores_city ON public.stores(city);

-- QR Codes
CREATE INDEX IF NOT EXISTS idx_qr_codes_product_id ON public.qr_codes(product_id);
CREATE INDEX IF NOT EXISTS idx_qr_codes_store_id ON public.qr_codes(store_id);

-- Wardrobe & Outfits
CREATE INDEX IF NOT EXISTS idx_wardrobes_customer_id ON public.wardrobes(customer_id);
CREATE INDEX IF NOT EXISTS idx_wardrobe_items_wardrobe_id ON public.wardrobe_items(wardrobe_id);
CREATE INDEX IF NOT EXISTS idx_wardrobe_items_product_id ON public.wardrobe_items(product_id);
CREATE INDEX IF NOT EXISTS idx_outfits_customer_id ON public.outfits(customer_id);
CREATE INDEX IF NOT EXISTS idx_outfit_items_outfit_id ON public.outfit_items(outfit_id);
CREATE INDEX IF NOT EXISTS idx_outfit_items_wardrobe_item_id ON public.outfit_items(wardrobe_item_id);

-- Commerce / Orders
CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON public.orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_store_id ON public.orders(store_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON public.order_items(product_id);

-- Intelligence / Recommendations / Notifications / Logs
CREATE INDEX IF NOT EXISTS idx_recommendations_customer_id ON public.recommendations(customer_id);
CREATE INDEX IF NOT EXISTS idx_recommendations_product_id ON public.recommendations(product_id);
CREATE INDEX IF NOT EXISTS idx_notifications_profile_id ON public.notifications(profile_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON public.notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_activity_logs_profile_id ON public.activity_logs(profile_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_store_id ON public.activity_logs(store_id);
