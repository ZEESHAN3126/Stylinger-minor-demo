-- 020_m11_storage.sql  (plan M-11; D-14)
-- JPEG/PNG only, max 2 MB (SRS 3.3.3) on the three in-scope buckets, and path-scoped policies:
--   product-images  {store_id}/{product_id}/{file}   write: owning merchant; read: public bucket URL
--   store-logos     {store_id}/{file}                write: owning merchant; read: public bucket URL
--   wardrobe-images {user_id}/{file}                 private; owning customer only (no admin, FR-165)
-- The 16 legacy storage policies from 008 are dropped. avatars, documents and future-ai-assets are
-- out of scope and become deny-all for app roles (public bucket URLs of avatars keep working).
-- Rollback: supabase/rollback/020_down.sql

update storage.buckets
   set file_size_limit = 2097152, allowed_mime_types = array['image/jpeg', 'image/png']
 where id in ('product-images', 'store-logos', 'wardrobe-images');

do $$
declare n text;
begin
  foreach n in array array[
    'Public read access for product images', 'Merchant upload access for product images',
    'Merchant modify access for product images', 'Merchant delete access for product images',
    'Owner read access for wardrobe images', 'Owner upload access for wardrobe images',
    'Owner delete access for wardrobe images', 'Public read access for avatars',
    'Owner upload access for avatars', 'Owner delete access for avatars',
    'Public read access for store logos', 'Merchant upload access for store logos',
    'Merchant read access for store documents', 'Merchant upload access for store documents',
    'Customer read access for AI assets', 'Customer upload access for AI assets'] loop
    execute format('drop policy if exists %I on storage.objects', n);
  end loop;
end $$;

-- product-images: first folder = own store id, second folder = a product of that store.
-- objects.name must be qualified inside EXISTS, otherwise it resolves to products.name.
drop policy if exists product_images_objects_own on storage.objects;
create policy product_images_objects_own on storage.objects for all to authenticated
  using (
    bucket_id = 'product-images'
    and (storage.foldername(name))[1] = (select app_private.my_store_id())::text
    and exists (select 1 from public.products p
                 where p.id::text = (storage.foldername(objects.name))[2]
                   and p.store_id = (select app_private.my_store_id()))
  )
  with check (
    bucket_id = 'product-images'
    and (storage.foldername(name))[1] = (select app_private.my_store_id())::text
    and exists (select 1 from public.products p
                 where p.id::text = (storage.foldername(objects.name))[2]
                   and p.store_id = (select app_private.my_store_id()))
  );

-- store-logos: first folder = own store id.
drop policy if exists store_logos_objects_own on storage.objects;
create policy store_logos_objects_own on storage.objects for all to authenticated
  using (bucket_id = 'store-logos' and (storage.foldername(name))[1] = (select app_private.my_store_id())::text)
  with check (bucket_id = 'store-logos' and (storage.foldername(name))[1] = (select app_private.my_store_id())::text);

-- wardrobe-images: first folder = own user id, customers only.
drop policy if exists wardrobe_images_objects_own on storage.objects;
create policy wardrobe_images_objects_own on storage.objects for all to authenticated
  using (bucket_id = 'wardrobe-images' and (storage.foldername(name))[1] = (select auth.uid())::text
         and (select app_private.is_customer()))
  with check (bucket_id = 'wardrobe-images' and (storage.foldername(name))[1] = (select auth.uid())::text
         and (select app_private.is_customer()));
