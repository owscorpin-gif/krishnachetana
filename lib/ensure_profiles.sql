-- Ensure every user has a profile record
-- Run this if some users are missing their profile data in the Table Editor.

INSERT INTO public.profiles (id, full_name, role, created_at)
SELECT u.id, '', 'student', u.created_at
FROM auth.users u
LEFT JOIN public.profiles p ON u.id = p.id
WHERE p.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- Grant permissions to ensure users can actually insert/update their own profiles
GRANT ALL ON TABLE public.profiles TO authenticated;
GRANT ALL ON TABLE public.profiles TO service_role;

-- 2. ENABLE RLS (just in case it wasn't)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 3. DROP OLD POLICIES for clean slate
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;

-- 4. CREATE ROBUST POLICIES
CREATE POLICY "Users can view own profile" ON public.profiles
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON public.profiles
    FOR INSERT WITH CHECK (auth.uid() = id);
