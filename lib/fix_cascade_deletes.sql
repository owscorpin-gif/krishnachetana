-- SQL Script to Enforce Cascade Deletion for Krishna Chetana Platform
-- Run this in your Supabase SQL Editor to ensure all related data is deleted when a course is removed.

-- 1. Fix Books -> Courses
ALTER TABLE public.books 
DROP CONSTRAINT IF EXISTS books_course_id_fkey;
ALTER TABLE public.books 
ADD CONSTRAINT books_course_id_fkey 
FOREIGN KEY (course_id) REFERENCES public.courses(id) ON DELETE CASCADE;

-- 2. Fix Lessons -> Courses
ALTER TABLE public.lessons 
DROP CONSTRAINT IF EXISTS lessons_course_id_fkey;
ALTER TABLE public.lessons 
ADD CONSTRAINT lessons_course_id_fkey 
FOREIGN KEY (course_id) REFERENCES public.courses(id) ON DELETE CASCADE;

-- 3. Fix Enrollments -> Courses
ALTER TABLE public.enrollments 
DROP CONSTRAINT IF EXISTS enrollments_course_id_fkey;
ALTER TABLE public.enrollments 
ADD CONSTRAINT enrollments_course_id_fkey 
FOREIGN KEY (course_id) REFERENCES public.courses(id) ON DELETE CASCADE;

-- 4. Fix Certificates -> Courses
ALTER TABLE public.certificates 
DROP CONSTRAINT IF EXISTS certificates_course_id_fkey;
ALTER TABLE public.certificates 
ADD CONSTRAINT certificates_course_id_fkey 
FOREIGN KEY (course_id) REFERENCES public.courses(id) ON DELETE CASCADE;

-- 5. Fix Quizzes -> Lessons
ALTER TABLE public.quizzes 
DROP CONSTRAINT IF EXISTS quizzes_lesson_id_fkey;
ALTER TABLE public.quizzes 
ADD CONSTRAINT quizzes_lesson_id_fkey 
FOREIGN KEY (lesson_id) REFERENCES public.lessons(id) ON DELETE CASCADE;

-- 6. Fix Quiz Results -> Lessons
ALTER TABLE public.quiz_results 
DROP CONSTRAINT IF EXISTS quiz_results_lesson_id_fkey;
ALTER TABLE public.quiz_results 
ADD CONSTRAINT quiz_results_lesson_id_fkey 
FOREIGN KEY (lesson_id) REFERENCES public.lessons(id) ON DELETE CASCADE;

-- 7. Fix User Progress -> Lessons
ALTER TABLE public.user_progress 
DROP CONSTRAINT IF EXISTS user_progress_lesson_id_fkey;
ALTER TABLE public.user_progress 
ADD CONSTRAINT user_progress_lesson_id_fkey 
FOREIGN KEY (lesson_id) REFERENCES public.lessons(id) ON DELETE CASCADE;

-- Force Supabase schema cache reload
NOTIFY pgrst, 'reload schema';
