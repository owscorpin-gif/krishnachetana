-- Student Management Schema for Krishna Chetana Platform

-- 1. Profiles Table (Linked to auth.users)
CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT,
    mobile TEXT,
    email TEXT,
    avatar_url TEXT,
    role TEXT DEFAULT 'student' CHECK (role IN ('student', 'admin', 'super_admin')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Ensure 'role' column exists (in case table was created previously without it)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='role') THEN
        ALTER TABLE public.profiles ADD COLUMN role TEXT DEFAULT 'student' CHECK (role IN ('student', 'admin', 'super_admin'));
    END IF;
END $$;

-- Force update the role constraint to include super_admin
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check 
CHECK (role IN ('student', 'admin', 'super_admin'));

-- 2. Enrollments Table
CREATE TABLE IF NOT EXISTS enrollments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
    enrolled_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    status TEXT CHECK (status IN ('active', 'completed', 'dropped')) DEFAULT 'active',
    UNIQUE(user_id, course_id)
);

-- 3. Certificates Table
CREATE TABLE IF NOT EXISTS certificates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
    certificate_url TEXT,
    issue_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, course_id)
);

-- 4. Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE certificates ENABLE ROW LEVEL SECURITY;

-- 6. Policies
-- 5. Helper Functions
CREATE OR REPLACE FUNCTION public.is_admin() 
RETURNS BOOLEAN 
LANGUAGE plpgsql 
SECURITY DEFINER 
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role IN ('admin', 'super_admin')
  );
END;
$$;

-- 6. Clean and Recreate Policies
DROP POLICY IF EXISTS "Profiles are viewable by owner and admins" ON profiles;
DROP POLICY IF EXISTS "Owners and admins can manage profiles" ON profiles;
DROP POLICY IF EXISTS "Enrollments are viewable by owner and admins" ON enrollments;
DROP POLICY IF EXISTS "Admins can manage all enrollments" ON enrollments;
DROP POLICY IF EXISTS "Certificates are viewable by everyone" ON certificates;
DROP POLICY IF EXISTS "Admins can manage all certificates" ON certificates;

-- Profiles Policies
CREATE POLICY "Profiles are viewable by owner and admins" ON profiles
    FOR SELECT USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "Owners and admins can manage profiles" ON profiles
    FOR ALL USING (auth.uid() = id OR public.is_admin());

-- Enrollments Policies
CREATE POLICY "Enrollments are viewable by owner and admins" ON enrollments
    FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Admins can manage all enrollments" ON enrollments
    FOR ALL USING (public.is_admin());

-- Certificates Policies
CREATE POLICY "Certificates are viewable by everyone" ON certificates
    FOR SELECT USING (true);

CREATE POLICY "Admins can manage all certificates" ON certificates
    FOR ALL USING (public.is_admin());

-- 7. Trigger to create profile on signup
--    SECURITY: Always assigns the default 'student' role regardless of any
--    `role` field passed in raw_user_meta_data — prevents signup-time escalation.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, mobile, role)
  VALUES (
    new.id,
    new.raw_user_meta_data->>'full_name',
    new.email,
    new.raw_user_meta_data->>'mobile',
    'student'  -- Always default; metadata role is intentionally ignored.
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 8. Backfill existing users into profiles
INSERT INTO public.profiles (id, email, full_name, mobile, role)
SELECT 
    id, 
    email, 
    raw_user_meta_data->>'full_name', 
    raw_user_meta_data->>'mobile',
    CASE 
        WHEN (raw_user_meta_data->>'is_admin')::boolean = true THEN 'admin'
        ELSE 'student'
    END
FROM auth.users
ON CONFLICT (id) DO UPDATE SET
    role = CASE 
        WHEN profiles.role IN ('admin', 'super_admin') THEN profiles.role 
        ELSE EXCLUDED.role 
    END,
    full_name = COALESCE(profiles.full_name, EXCLUDED.full_name),
    mobile = COALESCE(profiles.mobile, EXCLUDED.mobile);
