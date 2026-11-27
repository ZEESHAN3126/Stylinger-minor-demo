-- 005_triggers.sql
-- Create updated_at timestamp triggers and Supabase auth user creation triggers

-- Function to handle timestamp updates
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to handle inventory last_updated
CREATE OR REPLACE FUNCTION public.update_inventory_last_updated_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.last_updated = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger: profiles
DROP TRIGGER IF EXISTS tr_profiles_updated_at ON public.profiles;
CREATE TRIGGER tr_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger: style_preferences
DROP TRIGGER IF EXISTS tr_style_preferences_updated_at ON public.style_preferences;
CREATE TRIGGER tr_style_preferences_updated_at
    BEFORE UPDATE ON public.style_preferences
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger: body_profile
DROP TRIGGER IF EXISTS tr_body_profile_updated_at ON public.body_profile;
CREATE TRIGGER tr_body_profile_updated_at
    BEFORE UPDATE ON public.body_profile
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger: face_profile
DROP TRIGGER IF EXISTS tr_face_profile_updated_at ON public.face_profile;
CREATE TRIGGER tr_face_profile_updated_at
    BEFORE UPDATE ON public.face_profile
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger: color_profile
DROP TRIGGER IF EXISTS tr_color_profile_updated_at ON public.color_profile;
CREATE TRIGGER tr_color_profile_updated_at
    BEFORE UPDATE ON public.color_profile
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger: stores
DROP TRIGGER IF EXISTS tr_stores_updated_at ON public.stores;
CREATE TRIGGER tr_stores_updated_at
    BEFORE UPDATE ON public.stores
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger: products
DROP TRIGGER IF EXISTS tr_products_updated_at ON public.products;
CREATE TRIGGER tr_products_updated_at
    BEFORE UPDATE ON public.products
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger: inventory
DROP TRIGGER IF EXISTS tr_inventory_last_updated ON public.inventory;
CREATE TRIGGER tr_inventory_last_updated
    BEFORE UPDATE ON public.inventory
    FOR EACH ROW EXECUTE FUNCTION public.update_inventory_last_updated_column();

-- Supabase Auth Sync Trigger (handles automatic creation of profiles entry upon user signup)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (
        id,
        email,
        first_name,
        last_name,
        role,
        avatar
    )
    VALUES (
        new.id,
        new.email,
        COALESCE(new.raw_user_meta_data->>'first_name', ''),
        COALESCE(new.raw_user_meta_data->>'last_name', ''),
        COALESCE((new.raw_user_meta_data->>'role')::public.user_role, 'customer'::public.user_role),
        COALESCE(new.raw_user_meta_data->>'avatar', '')
    );
    RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
