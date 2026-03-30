-- ELEVATE TO SUPER ADMIN
-- Run this if you cannot perform administrative deletions from the dashboard.
-- Replace 'your-email@example.com' with your actual email.

UPDATE public.profiles
SET role = 'super_admin'
WHERE email = 'your-email@example.com';

-- IMPORTANT: Check if you are trying to delete YOURSELF.
-- You cannot delete the account you are currently logged in with.
-- If superadmin.test@example.com is YOUR account, the system will block deletion for safety.
