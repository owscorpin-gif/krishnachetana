-- Admin Policies for Krishna Chetana Platform

-- 0. Global Cleanup: Remove all existing policies on relevant tables to prevent "already exists" errors
DO $$ 
DECLARE 
    r RECORD;
BEGIN
    FOR r IN (
        SELECT policyname, tablename 
        FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename IN ('categories', 'courses', 'lessons', 'teachers', 'library_items', 'quizzes', 'quiz_results', 'user_progress', 'profiles', 'security_logs')
    ) LOOP
        EXECUTE 'DROP POLICY IF EXISTS "' || r.policyname || '" ON "' || r.tablename || '"';
    END LOOP;
END $$;

-- 1. Enable RLS on all tables
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE library_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE security_logs ENABLE ROW LEVEL SECURITY;

-- 2. POLICIES

-- 3. CATEGORIES Policies
DROP POLICY IF EXISTS "Categories are viewable by everyone" ON categories;
CREATE POLICY "Categories are viewable by everyone" ON categories FOR SELECT USING (true);
CREATE POLICY "Admins can manage categories" ON categories FOR ALL USING (public.is_admin());

-- 4. COURSES Policies
DROP POLICY IF EXISTS "Courses are viewable by everyone" ON courses;
DROP POLICY IF EXISTS "Admins can manage courses" ON courses;
CREATE POLICY "Courses are viewable by everyone" ON courses FOR SELECT USING (true);
CREATE POLICY "Admins can manage courses" ON courses FOR ALL USING (public.is_admin());

-- 5. LESSONS Policies
DROP POLICY IF EXISTS "Lessons are viewable by everyone" ON lessons;
DROP POLICY IF EXISTS "Admins can manage lessons" ON lessons;
CREATE POLICY "Lessons are viewable by everyone" ON lessons FOR SELECT USING (true);
CREATE POLICY "Admins can manage lessons" ON lessons FOR ALL USING (public.is_admin());

-- 6. QUIZZES Policies
DROP POLICY IF EXISTS "Quizzes are viewable by everyone" ON quizzes;
DROP POLICY IF EXISTS "Admins can manage quizzes" ON quizzes;
CREATE POLICY "Quizzes are viewable by everyone" ON quizzes FOR SELECT USING (true);
CREATE POLICY "Admins can manage quizzes" ON quizzes FOR ALL USING (public.is_admin());

-- 7. PROGRESS / RESULTS (Standard Users)
DROP POLICY IF EXISTS "Users can see their own progress" ON user_progress;
DROP POLICY IF EXISTS "Users can update their own progress" ON user_progress;
DROP POLICY IF EXISTS "Users can see their own results" ON quiz_results;
DROP POLICY IF EXISTS "Users can update their own results" ON quiz_results;

CREATE POLICY "Users can see their own progress" ON user_progress FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Users can update their own progress" ON user_progress FOR ALL USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Users can see their own results" ON quiz_results FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Users can update their own results" ON quiz_results FOR ALL USING (auth.uid() = user_id OR public.is_admin());

-- 8. TEACHERS Policies
CREATE POLICY "Teachers viewable by everyone" ON teachers FOR SELECT USING (true);
CREATE POLICY "Admins can manage teachers" ON teachers FOR ALL 
USING (public.is_admin()) 
WITH CHECK (public.is_admin());

-- 9. LIBRARY_ITEMS Policies
CREATE POLICY "Library items viewable by everyone" ON library_items FOR SELECT USING (true);
CREATE POLICY "Admins can manage library items" ON library_items FOR ALL 
USING (public.is_admin()) 
WITH CHECK (public.is_admin());

-- 10. SECURITY_LOGS Policies
DROP POLICY IF EXISTS "Security logs are viewable by admin" ON security_logs;
DROP POLICY IF EXISTS "System can insert security logs" ON security_logs;
CREATE POLICY "Security logs are viewable by admin" ON security_logs FOR ALL USING (public.is_admin());

---
--- 🛠️ HELPER: MAKE YOURSELF AN ADMIN 🛠️
---
-- UPDATE public.profiles 
-- SET role = 'admin'
-- WHERE email = 'your-email@example.com';
