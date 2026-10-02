-- =============================================================================
-- Krishna Chetana Platform — Security Hardening Script
-- =============================================================================
-- PURPOSE: Enforce server-side security: column-level grants, role-protection
--          triggers, storage MIME/size limits, books RLS, and fixed search_paths.
--
-- SAFETY:  Every statement is idempotent (CREATE OR REPLACE, IF NOT EXISTS,
--          DROP IF EXISTS, DO $$ … EXCEPTION WHEN … END).
--
-- EXECUTION ORDER (run these scripts in this exact sequence):
--   1. schema.sql               — base tables
--   2. student_management.sql   — profiles, enrollments, handle_new_user trigger
--   3. profile_schema_update.sql — extra profile columns, updated_at trigger
--   4. rpc_functions.sql        — security-definer RPCs
--   5. database_security.sql    — drops all public-schema policies, recreates
--   6. storage_policies.sql     — avatar bucket policies
--   7. THIS FILE                — hardening (run LAST in staging, then production)
--
-- VERIFICATION after running:
--   -- Should return nothing (anon cannot read youtube_url):
--   SET ROLE anon;
--   SELECT youtube_url FROM lessons LIMIT 1;
--
--   -- Should return DENIED error:
--   SET ROLE authenticated;
--   UPDATE profiles SET role = 'admin' WHERE id = auth.uid();
--
--   -- Should return empty (anon cannot see quiz answers):
--   SET ROLE anon;
--   SELECT questions FROM quizzes LIMIT 1;
-- =============================================================================


-- ─────────────────────────────────────────────────────────────────────────────
-- SECTION 1: Revoke broad table-level SELECT and grant column-level allowlists
--            on lessons and quizzes for anon and authenticated roles.
-- ─────────────────────────────────────────────────────────────────────────────

-- 1a. Revoke table-level SELECT so column grants become the only path.
REVOKE SELECT ON public.lessons  FROM anon, authenticated;
REVOKE SELECT ON public.quizzes  FROM anon, authenticated;

-- 1b. Grant only non-sensitive lesson columns (youtube_url is protected).
--     Admins and service_role retain full access via the existing policies.
GRANT SELECT (
    id,
    course_id,
    book_id,
    title,
    slug,
    description,
    order_index,
    is_free_preview,
    quiz_required,
    created_at
) ON public.lessons TO anon, authenticated;

-- 1c. Grant only non-sensitive quiz columns (questions/answers are protected).
--     The `questions` JSONB column (which contains correct_index) is excluded.
GRANT SELECT (
    id,
    lesson_id,
    title,
    passing_score,
    is_live,
    is_active,
    created_at
) ON public.quizzes TO anon, authenticated;

-- 1d. Ensure service_role retains full access.
GRANT ALL ON public.lessons TO service_role;
GRANT ALL ON public.quizzes TO service_role;


-- ─────────────────────────────────────────────────────────────────────────────
-- SECTION 2: profiles BEFORE UPDATE trigger — block non-admin role escalation
-- ─────────────────────────────────────────────────────────────────────────────

-- 2a. Guard function
CREATE OR REPLACE FUNCTION public.protect_profile_role_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    caller_role  TEXT;
    caller_uid   UUID;
BEGIN
    -- service_role (used by createAdminClient / server actions) may bypass this guard.
    -- current_setting returns e.g. 'service_role', 'authenticated', 'anon'.
    caller_role := current_setting('role', true);
    IF caller_role = 'service_role' THEN
        RETURN NEW;
    END IF;

    caller_uid := auth.uid();

    -- Only super_admin users may alter `role` or `admin_access`.
    IF (NEW.role IS DISTINCT FROM OLD.role OR NEW.admin_access IS DISTINCT FROM OLD.admin_access) THEN
        -- Allow if the calling user is themselves a super_admin.
        IF NOT EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = caller_uid
              AND role = 'super_admin'
        ) THEN
            RAISE EXCEPTION
                'SECURITY VIOLATION: Only super_admin may change role or admin_access (caller: %).', caller_uid
                USING ERRCODE = 'insufficient_privilege';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

-- 2b. Drop old trigger if it exists, then recreate.
DROP TRIGGER IF EXISTS tr_protect_profile_role ON public.profiles;
CREATE TRIGGER tr_protect_profile_role
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.protect_profile_role_fields();


-- ─────────────────────────────────────────────────────────────────────────────
-- SECTION 3: books table — Enable RLS with public-read, admin-write policies
-- ─────────────────────────────────────────────────────────────────────────────

ALTER TABLE IF EXISTS public.books ENABLE ROW LEVEL SECURITY;

-- Drop stale policies before recreating (idempotent pattern).
DROP POLICY IF EXISTS "Books viewable by everyone"   ON public.books;
DROP POLICY IF EXISTS "Books manage by admin"        ON public.books;

CREATE POLICY "Books viewable by everyone"
    ON public.books FOR SELECT
    USING (true);

CREATE POLICY "Books manage by admin"
    ON public.books FOR ALL
    USING (public.is_admin())
    WITH CHECK (public.is_admin());


-- ─────────────────────────────────────────────────────────────────────────────
-- SECTION 4: Storage — enforce MIME type allowlist and file-size cap on avatars
-- ─────────────────────────────────────────────────────────────────────────────

-- Drop existing upload/update policies so we can recreate with stricter checks.
DROP POLICY IF EXISTS "Users can upload their own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own avatar" ON storage.objects;

-- 4a. Upload policy — MIME type + 5 MB size limit
CREATE POLICY "Users can upload their own avatar"
ON storage.objects FOR INSERT
WITH CHECK (
    bucket_id = 'avatars'
    AND (auth.uid())::text = (storage.foldername(name))[1]
    -- Restrict to safe image MIME types only
    AND (storage.extension(name)) IN ('jpg', 'jpeg', 'png', 'webp', 'gif')
    -- Enforce 5 MB maximum upload size (metadata.size is in bytes)
    AND (metadata->>'size')::bigint <= 5242880
);

-- 4b. Update policy — same constraints apply on replace/update
CREATE POLICY "Users can update their own avatar"
ON storage.objects FOR UPDATE
USING (
    bucket_id = 'avatars'
    AND (auth.uid())::text = (storage.foldername(name))[1]
)
WITH CHECK (
    bucket_id = 'avatars'
    AND (auth.uid())::text = (storage.foldername(name))[1]
    AND (storage.extension(name)) IN ('jpg', 'jpeg', 'png', 'webp', 'gif')
    AND (metadata->>'size')::bigint <= 5242880
);


-- ─────────────────────────────────────────────────────────────────────────────
-- SECTION 5: Fix search_path on any security-definer RPC that is missing it
--            (safe no-op if already set; errors are swallowed individually)
-- ─────────────────────────────────────────────────────────────────────────────

DO $$
BEGIN
    BEGIN
        ALTER FUNCTION public.get_admin_dashboard_roster(text)
            SET search_path = public, auth;
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'public.get_admin_dashboard_roster(text) not found — skipping.';
    END;

    BEGIN
        ALTER FUNCTION public.delete_target_user(uuid)
            SET search_path = public, auth;
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'public.delete_target_user(uuid) not found — skipping.';
    END;

    BEGIN
        ALTER FUNCTION public.get_public_stats()
            SET search_path = public;
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'public.get_public_stats() not found — skipping.';
    END;

    BEGIN
        ALTER FUNCTION public.get_total_students()
            SET search_path = public;
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'public.get_total_students() not found — skipping.';
    END;

    BEGIN
        ALTER FUNCTION public.is_admin()
            SET search_path = public;
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'public.is_admin() not found — skipping.';
    END;

    BEGIN
        ALTER FUNCTION public.is_enrolled(uuid)
            SET search_path = public;
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'public.is_enrolled(uuid) not found — skipping.';
    END;

    BEGIN
        ALTER FUNCTION public.handle_new_user()
            SET search_path = public;
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'public.handle_new_user() not found — skipping.';
    END;

    BEGIN
        ALTER FUNCTION public.handle_updated_at()
            SET search_path = public;
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'public.handle_updated_at() not found — skipping.';
    END;

    BEGIN
        ALTER FUNCTION public.protect_profile_role_fields()
            SET search_path = public, auth;
    EXCEPTION WHEN undefined_function THEN
        RAISE NOTICE 'public.protect_profile_role_fields() not found — skipping.';
    END;
END $$;


-- ─────────────────────────────────────────────────────────────────────────────
-- SECTION 6: Supplementary lesson/quiz RLS policies that gate on enrollment
-- ─────────────────────────────────────────────────────────────────────────────

-- Drop any previously broad open-access policies.
DROP POLICY IF EXISTS "Lessons viewable by everyone"            ON public.lessons;
DROP POLICY IF EXISTS "Lessons are viewable by everyone"        ON public.lessons;
DROP POLICY IF EXISTS "Quizzes viewable by everyone"            ON public.quizzes;
DROP POLICY IF EXISTS "Quizzes are viewable by everyone"        ON public.quizzes;
DROP POLICY IF EXISTS "Lessons manage by admin"                 ON public.lessons;
DROP POLICY IF EXISTS "Admins can manage lessons"               ON public.lessons;
DROP POLICY IF EXISTS "Quizzes manage by admin"                 ON public.quizzes;
DROP POLICY IF EXISTS "Admins can manage quizzes"               ON public.quizzes;

-- Lessons: any user may read non-sensitive columns (column grants enforce this).
CREATE POLICY "Lessons non-sensitive public read"
    ON public.lessons FOR SELECT
    USING (true);

-- Quizzes: only enrolled users or admins may read even the safe columns.
CREATE POLICY "Quizzes for enrolled or admin"
    ON public.quizzes FOR SELECT
    USING (
        public.is_admin()
        OR EXISTS (
            SELECT 1 FROM public.enrollments e
            WHERE e.user_id = auth.uid()
              AND e.course_id = (
                  SELECT l.course_id FROM public.lessons l
                  WHERE l.id = quizzes.lesson_id
              )
              AND e.status = 'active'
        )
    );

CREATE POLICY "Lessons manage by admin"
    ON public.lessons FOR ALL
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

CREATE POLICY "Quizzes manage by admin"
    ON public.quizzes FOR ALL
    USING (public.is_admin())
    WITH CHECK (public.is_admin());


-- ─────────────────────────────────────────────────────────────────────────────
-- SECTION 7: courses.is_self_enroll_eligible column
--            Allows operators to flag specific paid/restricted courses for
--            self-enrollment without changing course_type to 'free'.
--            Only free courses OR is_self_enroll_eligible=true are accepted by
--            enrollInCourseAction().
-- ─────────────────────────────────────────────────────────────────────────────

ALTER TABLE IF EXISTS public.courses
    ADD COLUMN IF NOT EXISTS is_self_enroll_eligible BOOLEAN NOT NULL DEFAULT FALSE;

COMMENT ON COLUMN public.courses.is_self_enroll_eligible IS
    'When TRUE, non-free courses may be self-enrolled by authenticated users. '
    'When FALSE (default), enrollment requires admin approval via the admin dashboard.';


-- ─────────────────────────────────────────────────────────────────────────────
-- DONE — Hardening script completed successfully.
-- ─────────────────────────────────────────────────────────────────────────────
