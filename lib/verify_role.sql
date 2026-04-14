-- 🛠️ ROLE VERIFICATION & FIX 🛠️

-- 1. Check current role for your email
SELECT email, role 
FROM public.profiles 
WHERE email = 'krishnachetana.in@gmail.com'; -- <--- Replace with your admin email if different

-- 2. IF THE ROLE IS NOT 'super_admin', run the following:
-- UPDATE public.profiles 
-- SET role = 'super_admin' 
-- WHERE email = 'krishnachetana.in@gmail.com'; -- <--- Replace with your admin email if different

-- 3. Verify the role again
-- SELECT email, role FROM public.profiles WHERE email = 'krishnachetana.in@gmail.com';
