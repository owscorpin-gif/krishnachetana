-- Migration: Add live test status fields to quizzes table
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS is_live BOOLEAN DEFAULT FALSE;
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;

COMMENT ON COLUMN quizzes.is_live IS 'If true, the quiz is in Live Test mode. If false, it is a normal test (always available).';
COMMENT ON COLUMN quizzes.is_active IS 'Effective only in Live mode. If false, the live test is hidden/disabled for students.';
