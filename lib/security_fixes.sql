-- Security Fix for get_user_role
-- Resolves the 'mutable search_path' warning by explicitly setting the path.
-- We'll try the common signatures.

DO $$ 
BEGIN
    -- Fix for the version with no parameters
    BEGIN
        ALTER FUNCTION public.get_user_role() SET search_path = public;
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'public.get_user_role() with no params not found.';
    END;

    -- Fix for the version with UUID parameter
    BEGIN
        ALTER FUNCTION public.get_user_role(uuid) SET search_path = public;
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'public.get_user_role(uuid) not found.';
    END;
END $$;

-- Also ensuring my other functions are secure
ALTER FUNCTION public.get_admin_dashboard_roster(text) SET search_path = public, auth;
ALTER FUNCTION public.delete_target_user(uuid) SET search_path = public, auth;
ALTER FUNCTION public.handle_updated_at() SET search_path = public;
ALTER FUNCTION public.get_total_students() SET search_path = public;
ALTER FUNCTION public.handle_new_user() SET search_path = public;

-- 2. Drop insecure views (replaced by secure RPCs)
DROP VIEW IF EXISTS public.admin_user_view;
DROP MATERIALIZED VIEW IF EXISTS public.admin_user_view;
