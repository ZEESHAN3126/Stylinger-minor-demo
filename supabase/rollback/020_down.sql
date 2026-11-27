-- 020_down.sql: rollback of 020_m11_storage
-- LOCAL / test databases only. Run in reverse order (024 -> 009) with psql. Not a migration.

drop policy if exists product_images_objects_own on storage.objects;
drop policy if exists store_logos_objects_own on storage.objects;
drop policy if exists wardrobe_images_objects_own on storage.objects;
update storage.buckets set file_size_limit = null, allowed_mime_types = null
 where id in ('product-images', 'store-logos', 'wardrobe-images');

-- ===== original 008_storage.sql (verbatim, idempotent) =====
-- 008_storage.sql
-- Provision all 6 Supabase Storage Buckets and set up fine-grained storage security policies

-- ============================================================================
-- 1. Register Storage Buckets
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES 
    ('product-images', 'product-images', true),
    ('wardrobe-images', 'wardrobe-images', false),
    ('avatars', 'avatars', true),
    ('store-logos', 'store-logos', true),
    ('documents', 'documents', false),
    ('future-ai-assets', 'future-ai-assets', false)
ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public;

-- ============================================================================
-- 2. Storage Objects Policies
-- ============================================================================

-- product-images (Public read, Merchant write)
DROP POLICY IF EXISTS "Public read access for product images" ON storage.objects;
CREATE POLICY "Public read access for product images" ON storage.objects
    FOR SELECT USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Merchant upload access for product images" ON storage.objects;
CREATE POLICY "Merchant upload access for product images" ON storage.objects
    FOR INSERT WITH CHECK (
        bucket_id = 'product-images'
        AND (
            EXISTS (
                SELECT 1 FROM public.store_members 
                WHERE profile_id = auth.uid() 
                AND role IN ('Owner'::public.member_role, 'Manager'::public.member_role)
            ) OR public.is_admin()
        )
    );

DROP POLICY IF EXISTS "Merchant modify access for product images" ON storage.objects;
CREATE POLICY "Merchant modify access for product images" ON storage.objects
    FOR UPDATE USING (
        bucket_id = 'product-images'
        AND (
            EXISTS (
                SELECT 1 FROM public.store_members 
                WHERE profile_id = auth.uid() 
                AND role IN ('Owner'::public.member_role, 'Manager'::public.member_role)
            ) OR public.is_admin()
        )
    );

DROP POLICY IF EXISTS "Merchant delete access for product images" ON storage.objects;
CREATE POLICY "Merchant delete access for product images" ON storage.objects
    FOR DELETE USING (
        bucket_id = 'product-images'
        AND (
            EXISTS (
                SELECT 1 FROM public.store_members 
                WHERE profile_id = auth.uid() 
                AND role IN ('Owner'::public.member_role, 'Manager'::public.member_role)
            ) OR public.is_admin()
        )
    );

-- wardrobe-images (Private, Owner only)
DROP POLICY IF EXISTS "Owner read access for wardrobe images" ON storage.objects;
CREATE POLICY "Owner read access for wardrobe images" ON storage.objects
    FOR SELECT USING (
        bucket_id = 'wardrobe-images'
        AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
    );

DROP POLICY IF EXISTS "Owner upload access for wardrobe images" ON storage.objects;
CREATE POLICY "Owner upload access for wardrobe images" ON storage.objects
    FOR INSERT WITH CHECK (
        bucket_id = 'wardrobe-images'
        AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
    );

DROP POLICY IF EXISTS "Owner delete access for wardrobe images" ON storage.objects;
CREATE POLICY "Owner delete access for wardrobe images" ON storage.objects
    FOR DELETE USING (
        bucket_id = 'wardrobe-images'
        AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
    );

-- avatars (Public read, Profile Owner write)
DROP POLICY IF EXISTS "Public read access for avatars" ON storage.objects;
CREATE POLICY "Public read access for avatars" ON storage.objects
    FOR SELECT USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Owner upload access for avatars" ON storage.objects;
CREATE POLICY "Owner upload access for avatars" ON storage.objects
    FOR INSERT WITH CHECK (
        bucket_id = 'avatars'
        AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
    );

DROP POLICY IF EXISTS "Owner delete access for avatars" ON storage.objects;
CREATE POLICY "Owner delete access for avatars" ON storage.objects
    FOR DELETE USING (
        bucket_id = 'avatars'
        AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
    );

-- store-logos (Public read, Store Merchant write)
DROP POLICY IF EXISTS "Public read access for store logos" ON storage.objects;
CREATE POLICY "Public read access for store logos" ON storage.objects
    FOR SELECT USING (bucket_id = 'store-logos');

DROP POLICY IF EXISTS "Merchant upload access for store logos" ON storage.objects;
CREATE POLICY "Merchant upload access for store logos" ON storage.objects
    FOR INSERT WITH CHECK (
        bucket_id = 'store-logos'
        AND (
            EXISTS (
                SELECT 1 FROM public.store_members 
                WHERE profile_id = auth.uid() 
                AND role IN ('Owner'::public.member_role, 'Manager'::public.member_role)
            ) OR public.is_admin()
        )
    );

-- documents (Private, Merchant/Admin read & write)
DROP POLICY IF EXISTS "Merchant read access for store documents" ON storage.objects;
CREATE POLICY "Merchant read access for store documents" ON storage.objects
    FOR SELECT USING (
        bucket_id = 'documents'
        AND (
            EXISTS (
                SELECT 1 FROM public.store_members 
                WHERE profile_id = auth.uid() 
                AND role IN ('Owner'::public.member_role, 'Manager'::public.member_role)
            ) OR public.is_admin()
        )
    );

DROP POLICY IF EXISTS "Merchant upload access for store documents" ON storage.objects;
CREATE POLICY "Merchant upload access for store documents" ON storage.objects
    FOR INSERT WITH CHECK (
        bucket_id = 'documents'
        AND (
            EXISTS (
                SELECT 1 FROM public.store_members 
                WHERE profile_id = auth.uid() 
                AND role IN ('Owner'::public.member_role, 'Manager'::public.member_role)
            ) OR public.is_admin()
        )
    );

-- future-ai-assets (Private, Customer/System read & write)
DROP POLICY IF EXISTS "Customer read access for AI assets" ON storage.objects;
CREATE POLICY "Customer read access for AI assets" ON storage.objects
    FOR SELECT USING (
        bucket_id = 'future-ai-assets'
        AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
    );

DROP POLICY IF EXISTS "Customer upload access for AI assets" ON storage.objects;
CREATE POLICY "Customer upload access for AI assets" ON storage.objects
    FOR INSERT WITH CHECK (
        bucket_id = 'future-ai-assets'
        AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
    );
