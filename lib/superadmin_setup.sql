-- ELEVATE TO SUPER ADMIN
UPDATE public.profiles
SET role = 'super_admin'
WHERE email = 'krishnachetana.in@gmail.com';

-- IMPORTANT: Check if you are trying to delete YOURSELF.
-- You cannot delete the account you are currently logged in with.
-- If superadmin.test@example.com is YOUR account, the system will block deletion for safety.
