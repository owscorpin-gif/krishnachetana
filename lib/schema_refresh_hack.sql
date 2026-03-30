-- FORCE SCHEMA REFRESH HACK
-- If your new profile columns aren't showing up in the app, run this script.
-- It adds and removes a dummy column to force Supabase's API (PostgREST) to refresh its cache.

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS __force_schema_refresh__ BOOLEAN;
ALTER TABLE public.profiles DROP COLUMN IF EXISTS __force_schema_refresh__;

-- Also, re-verify that the columns exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='initiation_name') THEN
        RAISE NOTICE 'initiation_name column missing!';
    ELSE
        RAISE NOTICE 'initiation_name column exists.';
    END IF;
END $$;
