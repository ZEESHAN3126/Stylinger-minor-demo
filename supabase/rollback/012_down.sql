-- 012_down.sql: rollback of 012_m02_profiles_roles
-- LOCAL / test databases only. Run in reverse order (024 -> 009) with psql. Not a migration.

drop function if exists public.auth_record_login_success(uuid);
drop function if exists public.auth_record_login_failure(text);
drop function if exists public.auth_login_status(text);
drop function if exists public.complete_password_change();
drop trigger if exists tr_profiles_guard on public.profiles;
drop function if exists app_private.profiles_guard();
alter table public.profiles drop constraint if exists ck_profiles_failed_login_count;
alter table public.profiles drop column if exists full_name, drop column if exists must_change_password,
  drop column if exists locked_until, drop column if exists failed_login_count;

-- original signup function from 005_triggers.sql (verbatim; re-opens D-02 by design of the rollback)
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
