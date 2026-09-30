-- Schema for Community Stories (Testimonials)

-- 1. Create Testimonials Table
CREATE TABLE IF NOT EXISTS public.testimonials (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    avatar TEXT,
    rating INTEGER NOT NULL DEFAULT 5 CHECK (rating >= 1 AND rating <= 5),
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Ensure service_role and authenticated users have all privileges on table
GRANT ALL ON TABLE public.testimonials TO authenticated;
GRANT ALL ON TABLE public.testimonials TO anon;
GRANT ALL ON TABLE public.testimonials TO service_role;

-- 2. Enable Row Level Security (RLS)
ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;

-- 3. Clean existing policies (for idempotency)
DROP POLICY IF EXISTS "Testimonials are viewable by everyone" ON public.testimonials;
DROP POLICY IF EXISTS "Any authenticated user can insert a testimonial" ON public.testimonials;
DROP POLICY IF EXISTS "Admins or creators can manage testimonials" ON public.testimonials;

-- 4. Create Policies

-- Allow anyone (public/anon) to read testimonials
CREATE POLICY "Testimonials are viewable by everyone" ON public.testimonials
    FOR SELECT USING (true);

-- Allow any authenticated user (Student, Admin, Super Admin) to insert a story
CREATE POLICY "Any authenticated user can insert a testimonial" ON public.testimonials
    FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- Allow creators or admins to update or delete stories
CREATE POLICY "Admins or creators can manage testimonials" ON public.testimonials
    FOR ALL USING (
        auth.uid() = user_id 
        OR (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid()) IN ('admin', 'super_admin')
    );
