-- =============================================================================
-- Krishna Chetana Platform — Core Database Security (RLS & Least Privilege)
-- =============================================================================
-- EXECUTION ORDER — run scripts in this sequence:
--   1. schema.sql                 — base tables
--   2. student_management.sql     — profiles, enrollments, handle_new_user
--   3. profile_schema_update.sql  — extra profile columns, updated_at trigger
--   4. rpc_functions.sql          — security-definer RPCs
--   5. THIS FILE                  — drops all public-schema policies, recreates
--   6. storage_policies.sql       — avatar bucket base policies
--   7. security_hardening.sql     — column grants, role trigger, stricter RLS
--                                   (run LAST, in staging first)
-- =============================================================================

-- 0. Ensure Required Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Enable RLS on all tables (Consolidated)
ALTER TABLE IF EXISTS categories    ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS courses       ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS books         ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS lessons       ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS user_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS quizzes       ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS quiz_results  ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS profiles      ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS enrollments   ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS security_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS blocked_ips   ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS login_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS user_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS teachers      ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS library_items ENABLE ROW LEVEL SECURITY;

-- 2. Drop ALL existing public-schema policies for a clean slate.
--    security_hardening.sql will add the stricter replacements afterwards.
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN (SELECT policyname, tablename FROM pg_policies WHERE schemaname = 'public') LOOP
        EXECUTE 'DROP POLICY IF EXISTS "' || r.policyname || '" ON public."' || r.tablename || '"';
    END LOOP;
END $$;

-- 3. Core Content Policies (Public Read, Admin Write)
CREATE POLICY "Categories viewable by everyone" ON categories FOR SELECT USING (true);
CREATE POLICY "Categories manage by admin" ON categories FOR ALL USING (public.is_admin());

CREATE POLICY "Courses viewable by everyone" ON courses FOR SELECT USING (true);
CREATE POLICY "Courses manage by admin" ON courses FOR ALL USING (public.is_admin());

CREATE POLICY "Lessons viewable by everyone" ON lessons FOR SELECT USING (true);
CREATE POLICY "Lessons manage by admin" ON lessons FOR ALL USING (public.is_admin());

CREATE POLICY "Teachers viewable by everyone" ON teachers FOR SELECT USING (true);
CREATE POLICY "Teachers manage by admin" ON teachers FOR ALL 
USING (public.is_admin()) 
WITH CHECK (public.is_admin());

CREATE POLICY "Library items viewable by everyone" ON library_items FOR SELECT USING (true);
CREATE POLICY "Library items manage by admin" ON library_items FOR ALL 
USING (public.is_admin()) 
WITH CHECK (public.is_admin());

CREATE POLICY "Quizzes viewable by everyone" ON quizzes FOR SELECT USING (true);
CREATE POLICY "Quizzes manage by admin" ON quizzes FOR ALL USING (public.is_admin());

-- 4. User-Specific Data Policies (Owner Read/Write, Admin Read)
CREATE POLICY "User profiles owner access" ON profiles
    FOR SELECT USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "User profiles owner manage" ON profiles
    FOR ALL USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "User progress owner and admin" ON user_progress
    FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "User progress owner manage" ON user_progress
    FOR ALL USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Quiz results owner and admin" ON quiz_results
    FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Quiz results owner manage" ON quiz_results
    FOR ALL USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Enrollments owner and admin" ON enrollments
    FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "User sessions owner and admin" ON user_sessions
    FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "User sessions owner update" ON user_sessions
    FOR UPDATE USING (auth.uid() = user_id);

-- 5. Security Sensitive Tables (Admin Only)
CREATE POLICY "Security logs manage by admin" ON security_logs
    FOR ALL USING (public.is_admin());

CREATE POLICY "Blocked IPs admin only" ON blocked_ips
    FOR ALL USING (public.is_admin());

CREATE POLICY "Login attempts restricted" ON login_attempts
    FOR SELECT USING (public.is_admin());

-- 6. Ensure security definer functions are strictly set
ALTER FUNCTION public.is_admin() SECURITY DEFINER;
ALTER FUNCTION public.is_enrolled(UUID) SECURITY DEFINER;
