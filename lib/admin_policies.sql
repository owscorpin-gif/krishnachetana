-- Admin Policies for Krishna Chetana Platform

-- 1. Enable RLS on all tables
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;

-- 2. Create Admin Policy Helper Function
-- This checks if the user has is_admin: true in their metadata
CREATE OR REPLACE FUNCTION is_admin() 
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (auth.jwt() -> 'user_metadata' ->> 'is_admin')::boolean = true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. CATEGORIES Policies
CREATE POLICY "Categories are viewable by everyone" ON categories FOR SELECT USING (true);
CREATE POLICY "Admins can manage categories" ON categories FOR ALL USING (is_admin());

-- 4. COURSES Policies
CREATE POLICY "Courses are viewable by everyone" ON courses FOR SELECT USING (true);
CREATE POLICY "Admins can manage courses" ON courses FOR ALL USING (is_admin());

-- 5. LESSONS Policies
CREATE POLICY "Lessons are viewable by everyone" ON lessons FOR SELECT USING (true);
CREATE POLICY "Admins can manage lessons" ON lessons FOR ALL USING (is_admin());

-- 6. QUIZZES Policies
CREATE POLICY "Quizzes are viewable by everyone" ON quizzes FOR SELECT USING (true);
CREATE POLICY "Admins can manage quizzes" ON quizzes FOR ALL USING (is_admin());

-- 7. PROGRESS / RESULTS (Standard Users)
CREATE POLICY "Users can see their own progress" ON user_progress FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update their own progress" ON user_progress FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can see their own results" ON quiz_results FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update their own results" ON quiz_results FOR ALL USING (auth.uid() = user_id);

---
--- 🛠️ HELPER: MAKE YOURSELF AN ADMIN 🛠️
--- Run this if you cannot edit metadata in the UI. 
--- Replace 'your-email@example.com' with your account email.
---
-- UPDATE auth.users 
-- SET raw_user_meta_data = 
--   COALESCE(raw_user_meta_data, '{}'::jsonb) || '{"is_admin": true}'::jsonb
-- WHERE email = 'your-email@example.com';
