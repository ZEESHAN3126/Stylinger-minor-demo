-- 006_functions.sql
-- Create helper functions for Row Level Security (RLS) policies and multi-tenant store authorization

-- Helper function to check if the current authenticated user is a platform admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'admin'::public.user_role
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Helper function to retrieve the store member role of the current authenticated user for a specific store
CREATE OR REPLACE FUNCTION public.get_store_role(store_uuid UUID)
RETURNS public.member_role AS $$
DECLARE
    found_role public.member_role;
BEGIN
    SELECT role INTO found_role
    FROM public.store_members
    WHERE store_id = store_uuid AND profile_id = auth.uid();
    
    RETURN found_role;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Helper function to verify if the current authenticated user is any member (Owner, Manager, Staff) of a specific store
CREATE OR REPLACE FUNCTION public.is_store_member(store_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.store_members
        WHERE store_id = store_uuid AND profile_id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;
