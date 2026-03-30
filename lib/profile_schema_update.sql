-- Update Profiles Table with additional fields for user management
-- Run this in Supabase SQL Editor

-- 1. Add new columns to profiles if they don't exist
DO $$ 
BEGIN 
    -- Initiation Name
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='initiation_name') THEN
        ALTER TABLE public.profiles ADD COLUMN initiation_name TEXT;
    END IF;

    -- Spiritual Master
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='spiritual_master') THEN
        ALTER TABLE public.profiles ADD COLUMN spiritual_master TEXT;
    END IF;

    -- Temple Association
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='temple_association') THEN
        ALTER TABLE public.profiles ADD COLUMN temple_association TEXT;
    END IF;

    -- Father Name
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='father_name') THEN
        ALTER TABLE public.profiles ADD COLUMN father_name TEXT;
    END IF;

    -- Mother Name
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='mother_name') THEN
        ALTER TABLE public.profiles ADD COLUMN mother_name TEXT;
    END IF;

    -- Country
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='country') THEN
        ALTER TABLE public.profiles ADD COLUMN country TEXT;
    END IF;

    -- Address
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='address') THEN
        ALTER TABLE public.profiles ADD COLUMN address TEXT;
    END IF;

    -- Pin Code
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='pin_code') THEN
        ALTER TABLE public.profiles ADD COLUMN pin_code TEXT;
    END IF;

    -- State
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='state') THEN
        ALTER TABLE public.profiles ADD COLUMN state TEXT;
    END IF;

    -- City
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='city') THEN
        ALTER TABLE public.profiles ADD COLUMN city TEXT;
    END IF;

    -- Qualification
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='qualification') THEN
        ALTER TABLE public.profiles ADD COLUMN qualification TEXT;
    END IF;

    -- Update Role Constraint to allow super_admin and user
    -- (A cleanup step ensures no existing invalid rows block this)
    UPDATE public.profiles SET role = 'student' WHERE role NOT IN ('student', 'admin', 'super_admin', 'user');
    ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
    ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check CHECK (role IN ('student', 'admin', 'super_admin', 'user'));

END $$;

-- 2. Add an index for faster profile lookups by email if not already present
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);

-- 3. Add auto-update trigger for updated_at
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql
SET search_path = public;

DROP TRIGGER IF EXISTS tr_profiles_updated_at ON public.profiles;
CREATE TRIGGER tr_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();
