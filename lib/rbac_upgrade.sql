-- RBAC & Security Upgrade for Krishna Chetana Platform

-- 1. Ensure profiles table has the correct role constraint
ALTER TABLE public.profiles 
DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE public.profiles 
ADD CONSTRAINT profiles_role_check 
CHECK (role IN ('student', 'admin', 'super_admin'));

-- 2. Helper function to check enrollment (Paid Status)
CREATE OR REPLACE FUNCTION public.is_enrolled(course_uuid UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.enrollments
    WHERE user_id = auth.uid() AND course_id = course_uuid AND status = 'active'
  );
END;
$$;

-- 3. Update Lesson RLS Policies
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Lessons are viewable by everyone" ON public.lessons;
DROP POLICY IF EXISTS "Admins can manage all lessons" ON public.lessons;

-- Allow SELECT for everyone (Guest/Free) but we will restrict content in the app logic or more granularly here
DROP POLICY IF EXISTS "Lessons are viewable by everyone" ON public.lessons;
CREATE POLICY "Lessons are viewable by everyone" ON public.lessons
    FOR SELECT USING (true);

-- HOWEVER, we want to enforce content protection at the database level for the video/sensitive data if possible.
-- For now, let's ensure only Admins can INSERT/UPDATE/DELETE.
DROP POLICY IF EXISTS "Admins can manage all lessons" ON public.lessons;
CREATE POLICY "Admins can manage all lessons" ON public.lessons
    FOR ALL USING (public.is_admin());

-- 4. Granular Enrollment RLS
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own enrollments" ON public.enrollments;
CREATE POLICY "Users can view their own enrollments" ON public.enrollments
    FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

-- 5. Secure JWT Settings (This is usually done in Supabase Dashboard, but documenting here)
-- Ensure 'auth.users' has long-enough but rotating refresh tokens.
-- This SQL script is mostly for schema and RLS.
