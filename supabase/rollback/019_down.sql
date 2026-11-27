-- 019_down.sql: rollback of 019_m10_rls
-- LOCAL / test databases only. Run in reverse order (024 -> 009) with psql. Not a migration.

do $$
declare r record;
begin
  for r in select tablename, policyname from pg_policies where schemaname = 'public' loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;
drop function if exists app_private.email_verified(uuid);
grant all on all tables in schema public to anon, authenticated, service_role;   -- Supabase default grants

-- ===== original 007_rls.sql (verbatim) =====
-- 007_rls.sql
-- Enable Row Level Security (RLS) on all 23 tables and define granular production-ready access control policies

-- ============================================================================
-- 1. Enable RLS on all tables
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.style_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.body_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.face_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.color_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qr_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wardrobes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wardrobe_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outfits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outfit_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recommendation_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 2. Profiles Policies
-- ============================================================================
DROP POLICY IF EXISTS "Profiles are readable by owner or admin" ON public.profiles;
CREATE POLICY "Profiles are readable by owner or admin" ON public.profiles
    FOR SELECT USING (id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
CREATE POLICY "Users can insert their own profile" ON public.profiles
    FOR INSERT WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile" ON public.profiles
    FOR UPDATE USING (id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Only admins can delete profiles" ON public.profiles;
CREATE POLICY "Only admins can delete profiles" ON public.profiles
    FOR DELETE USING (public.is_admin());

-- ============================================================================
-- 3. Style / Body / Face / Color Profile Policies
-- ============================================================================
-- style_preferences
DROP POLICY IF EXISTS "Style preferences readable by owner or admin" ON public.style_preferences;
CREATE POLICY "Style preferences readable by owner or admin" ON public.style_preferences
    FOR SELECT USING (profile_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Style preferences manageable by owner" ON public.style_preferences;
CREATE POLICY "Style preferences manageable by owner" ON public.style_preferences
    FOR ALL USING (profile_id = auth.uid() OR public.is_admin());

-- body_profile
DROP POLICY IF EXISTS "Body profile readable by owner or admin" ON public.body_profile;
CREATE POLICY "Body profile readable by owner or admin" ON public.body_profile
    FOR SELECT USING (profile_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Body profile manageable by owner" ON public.body_profile;
CREATE POLICY "Body profile manageable by owner" ON public.body_profile
    FOR ALL USING (profile_id = auth.uid() OR public.is_admin());

-- face_profile
DROP POLICY IF EXISTS "Face profile readable by owner or admin" ON public.face_profile;
CREATE POLICY "Face profile readable by owner or admin" ON public.face_profile
    FOR SELECT USING (profile_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Face profile manageable by owner" ON public.face_profile;
CREATE POLICY "Face profile manageable by owner" ON public.face_profile
    FOR ALL USING (profile_id = auth.uid() OR public.is_admin());

-- color_profile
DROP POLICY IF EXISTS "Color profile readable by owner or admin" ON public.color_profile;
CREATE POLICY "Color profile readable by owner or admin" ON public.color_profile
    FOR SELECT USING (profile_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Color profile manageable by owner" ON public.color_profile;
CREATE POLICY "Color profile manageable by owner" ON public.color_profile
    FOR ALL USING (profile_id = auth.uid() OR public.is_admin());

-- ============================================================================
-- 4. Stores Policies
-- ============================================================================
DROP POLICY IF EXISTS "Stores are publicly readable" ON public.stores;
CREATE POLICY "Stores are publicly readable" ON public.stores
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Authenticated merchants can insert stores" ON public.stores;
CREATE POLICY "Authenticated merchants can insert stores" ON public.stores
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Store owners can update their store" ON public.stores;
CREATE POLICY "Store owners can update their store" ON public.stores
    FOR UPDATE USING (public.get_store_role(id) = 'Owner'::public.member_role OR public.is_admin());

DROP POLICY IF EXISTS "Store owners can delete their store" ON public.stores;
CREATE POLICY "Store owners can delete their store" ON public.stores
    FOR DELETE USING (public.get_store_role(id) = 'Owner'::public.member_role OR public.is_admin());

-- ============================================================================
-- 5. Store Members Policies
-- ============================================================================
DROP POLICY IF EXISTS "Store members visible to self, manager, owner, or admin" ON public.store_members;
CREATE POLICY "Store members visible to self, manager, owner, or admin" ON public.store_members
    FOR SELECT USING (
        profile_id = auth.uid() 
        OR public.get_store_role(store_id) IN ('Owner'::public.member_role, 'Manager'::public.member_role)
        OR public.is_admin()
    );

DROP POLICY IF EXISTS "Store members managed by store owner or admin" ON public.store_members;
CREATE POLICY "Store members managed by store owner or admin" ON public.store_members
    FOR ALL USING (
        public.get_store_role(store_id) = 'Owner'::public.member_role OR public.is_admin()
    );

-- ============================================================================
-- 6. Addresses Policies
-- ============================================================================
DROP POLICY IF EXISTS "Addresses managed by owner" ON public.addresses;
CREATE POLICY "Addresses managed by owner" ON public.addresses
    FOR ALL USING (profile_id = auth.uid() OR public.is_admin());

-- ============================================================================
-- 7. Categories Policies
-- ============================================================================
DROP POLICY IF EXISTS "Categories are publicly readable" ON public.categories;
CREATE POLICY "Categories are publicly readable" ON public.categories
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Categories manageable by admin" ON public.categories;
CREATE POLICY "Categories manageable by admin" ON public.categories
    FOR ALL USING (public.is_admin());

-- ============================================================================
-- 8. Products & Product Images Policies
-- ============================================================================
-- products
DROP POLICY IF EXISTS "Products are publicly readable" ON public.products;
CREATE POLICY "Products are publicly readable" ON public.products
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Products insertable by store owner or manager" ON public.products;
CREATE POLICY "Products insertable by store owner or manager" ON public.products
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.store_members 
            WHERE profile_id = auth.uid() 
            AND role IN ('Owner'::public.member_role, 'Manager'::public.member_role)
        ) OR public.is_admin()
    );

DROP POLICY IF EXISTS "Products updatable by store owner or manager" ON public.products;
CREATE POLICY "Products updatable by store owner or manager" ON public.products
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.inventory i
            JOIN public.store_members sm ON i.store_id = sm.store_id
            WHERE i.product_id = products.id 
            AND sm.profile_id = auth.uid()
            AND sm.role IN ('Owner'::public.member_role, 'Manager'::public.member_role)
        ) OR public.is_admin()
    );

DROP POLICY IF EXISTS "Products deletable by store owner or manager" ON public.products;
CREATE POLICY "Products deletable by store owner or manager" ON public.products
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.inventory i
            JOIN public.store_members sm ON i.store_id = sm.store_id
            WHERE i.product_id = products.id 
            AND sm.profile_id = auth.uid()
            AND sm.role IN ('Owner'::public.member_role, 'Manager'::public.member_role)
        ) OR public.is_admin()
    );

-- product_images
DROP POLICY IF EXISTS "Product images are publicly readable" ON public.product_images;
CREATE POLICY "Product images are publicly readable" ON public.product_images
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Product images manageable by store owner or manager" ON public.product_images;
CREATE POLICY "Product images manageable by store owner or manager" ON public.product_images
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.products p
            JOIN public.inventory i ON p.id = i.product_id
            JOIN public.store_members sm ON i.store_id = sm.store_id
            WHERE p.id = product_images.product_id
            AND sm.profile_id = auth.uid()
            AND sm.role IN ('Owner'::public.member_role, 'Manager'::public.member_role)
        ) OR public.is_admin()
    );

-- ============================================================================
-- 9. Inventory Policies
-- ============================================================================
DROP POLICY IF EXISTS "Inventory is publicly readable" ON public.inventory;
CREATE POLICY "Inventory is publicly readable" ON public.inventory
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Inventory updatable by any store staff member" ON public.inventory;
CREATE POLICY "Inventory updatable by any store staff member" ON public.inventory
    FOR UPDATE USING (
        public.is_store_member(store_id) OR public.is_admin()
    );

DROP POLICY IF EXISTS "Inventory manageable by store owner or manager" ON public.inventory;
CREATE POLICY "Inventory manageable by store owner or manager" ON public.inventory
    FOR ALL USING (
        public.get_store_role(store_id) IN ('Owner'::public.member_role, 'Manager'::public.member_role)
        OR public.is_admin()
    );

-- ============================================================================
-- 10. QR Codes Policies
-- ============================================================================
DROP POLICY IF EXISTS "QR codes are publicly readable" ON public.qr_codes;
CREATE POLICY "QR codes are publicly readable" ON public.qr_codes
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "QR codes manageable by store owner or manager" ON public.qr_codes;
CREATE POLICY "QR codes manageable by store owner or manager" ON public.qr_codes
    FOR ALL USING (
        public.get_store_role(store_id) IN ('Owner'::public.member_role, 'Manager'::public.member_role)
        OR public.is_admin()
    );

-- ============================================================================
-- 11. Wardrobes & Wardrobe Items Policies
-- ============================================================================
-- wardrobes
DROP POLICY IF EXISTS "Wardrobes manageable by customer" ON public.wardrobes;
CREATE POLICY "Wardrobes manageable by customer" ON public.wardrobes
    FOR ALL USING (customer_id = auth.uid() OR public.is_admin());

-- wardrobe_items
DROP POLICY IF EXISTS "Wardrobe items manageable by wardrobe customer" ON public.wardrobe_items;
CREATE POLICY "Wardrobe items manageable by wardrobe customer" ON public.wardrobe_items
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.wardrobes 
            WHERE id = wardrobe_id AND customer_id = auth.uid()
        ) OR public.is_admin()
    );

-- ============================================================================
-- 12. Outfits & Outfit Items Policies
-- ============================================================================
-- outfits
DROP POLICY IF EXISTS "Outfits manageable by customer" ON public.outfits;
CREATE POLICY "Outfits manageable by customer" ON public.outfits
    FOR ALL USING (customer_id = auth.uid() OR public.is_admin());

-- outfit_items
DROP POLICY IF EXISTS "Outfit items manageable by outfit customer" ON public.outfit_items;
CREATE POLICY "Outfit items manageable by outfit customer" ON public.outfit_items
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.outfits
            WHERE id = outfit_id AND customer_id = auth.uid()
        ) OR public.is_admin()
    );

-- ============================================================================
-- 13. Orders & Order Items Policies
-- ============================================================================
-- orders
DROP POLICY IF EXISTS "Orders readable by customer, store staff, or admin" ON public.orders;
CREATE POLICY "Orders readable by customer, store staff, or admin" ON public.orders
    FOR SELECT USING (
        customer_id = auth.uid() 
        OR public.is_store_member(store_id) 
        OR public.is_admin()
    );

DROP POLICY IF EXISTS "Orders insertable by customer" ON public.orders;
CREATE POLICY "Orders insertable by customer" ON public.orders
    FOR INSERT WITH CHECK (customer_id = auth.uid());

DROP POLICY IF EXISTS "Orders updatable by store staff or admin" ON public.orders;
CREATE POLICY "Orders updatable by store staff or admin" ON public.orders
    FOR UPDATE USING (public.is_store_member(store_id) OR public.is_admin());

DROP POLICY IF EXISTS "Orders deletable by admin" ON public.orders;
CREATE POLICY "Orders deletable by admin" ON public.orders
    FOR DELETE USING (public.is_admin());

-- order_items
DROP POLICY IF EXISTS "Order items readable by customer, store staff, or admin" ON public.order_items;
CREATE POLICY "Order items readable by customer, store staff, or admin" ON public.order_items
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.orders 
            WHERE id = order_id AND (customer_id = auth.uid() OR public.is_store_member(store_id))
        ) OR public.is_admin()
    );

DROP POLICY IF EXISTS "Order items insertable by customer" ON public.order_items;
CREATE POLICY "Order items insertable by customer" ON public.order_items
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.orders 
            WHERE id = order_id AND customer_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Order items manageable by admin" ON public.order_items;
CREATE POLICY "Order items manageable by admin" ON public.order_items
    FOR ALL USING (public.is_admin());

-- ============================================================================
-- 14. Recommendations & Feedback Policies
-- ============================================================================
-- recommendations
DROP POLICY IF EXISTS "Recommendations readable by customer or admin" ON public.recommendations;
CREATE POLICY "Recommendations readable by customer or admin" ON public.recommendations
    FOR SELECT USING (customer_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Recommendations manageable by admin" ON public.recommendations;
CREATE POLICY "Recommendations manageable by admin" ON public.recommendations
    FOR ALL USING (public.is_admin());

-- recommendation_feedback
DROP POLICY IF EXISTS "Recommendation feedback manageable by customer or admin" ON public.recommendation_feedback;
CREATE POLICY "Recommendation feedback manageable by customer or admin" ON public.recommendation_feedback
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.recommendations
            WHERE id = recommendation_id AND customer_id = auth.uid()
        ) OR public.is_admin()
    );

-- ============================================================================
-- 15. Notifications Policies
-- ============================================================================
DROP POLICY IF EXISTS "Notifications readable and updatable by profile owner" ON public.notifications;
CREATE POLICY "Notifications readable and updatable by profile owner" ON public.notifications
    FOR ALL USING (profile_id = auth.uid() OR public.is_admin());

-- ============================================================================
-- 16. Activity Logs Policies
-- ============================================================================
DROP POLICY IF EXISTS "Activity logs readable by profile owner, store manager, owner, or admin" ON public.activity_logs;
CREATE POLICY "Activity logs readable by profile owner, store manager, owner, or admin" ON public.activity_logs
    FOR SELECT USING (
        profile_id = auth.uid()
        OR (store_id IS NOT NULL AND public.get_store_role(store_id) IN ('Owner'::public.member_role, 'Manager'::public.member_role))
        OR public.is_admin()
    );

DROP POLICY IF EXISTS "Activity logs insertable by authenticated users" ON public.activity_logs;
CREATE POLICY "Activity logs insertable by authenticated users" ON public.activity_logs
    FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
