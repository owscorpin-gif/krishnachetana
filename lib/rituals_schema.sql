-- 1. Rituals Definitions Table
CREATE TABLE IF NOT EXISTS rituals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    description TEXT,
    price TEXT DEFAULT 'From $108',
    video_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Ritual Bookings Table (Linked to Profiles for name fetching)
CREATE TABLE IF NOT EXISTS ritual_bookings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    ritual_id UUID REFERENCES rituals(id) ON DELETE CASCADE,
    user_name TEXT NOT NULL,
    mobile TEXT NOT NULL,
    whatsapp TEXT,
    status TEXT CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')) DEFAULT 'pending',
    assigned_admin_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Permanent Fix for existing tables: Force update relationships
ALTER TABLE public.ritual_bookings 
DROP CONSTRAINT IF EXISTS ritual_bookings_user_id_fkey;
ALTER TABLE public.ritual_bookings 
ADD CONSTRAINT ritual_bookings_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE SET NULL;

ALTER TABLE public.ritual_bookings 
DROP CONSTRAINT IF EXISTS ritual_bookings_assigned_admin_id_fkey;
ALTER TABLE public.ritual_bookings 
ADD CONSTRAINT ritual_bookings_assigned_admin_id_fkey FOREIGN KEY (assigned_admin_id) REFERENCES public.profiles(id) ON DELETE SET NULL;

-- Force Supabase schema cache reload
NOTIFY pgrst, 'reload schema';

-- 3. Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    type TEXT DEFAULT 'info',
    is_read BOOLEAN DEFAULT FALSE,
    link TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Enable RLS
ALTER TABLE rituals ENABLE ROW LEVEL SECURITY;
ALTER TABLE ritual_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- 5. Policies
-- Rituals: Viewable by everyone, Managed by Admins
DROP POLICY IF EXISTS "Rituals viewable by everyone" ON rituals;
CREATE POLICY "Rituals viewable by everyone" ON rituals FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins manage rituals" ON rituals;
CREATE POLICY "Admins manage rituals" ON rituals FOR ALL USING (public.is_admin());

-- Bookings: Viewable by owner and assigned admin, Managed by Admins
DROP POLICY IF EXISTS "Bookings viewable by owner and admin" ON ritual_bookings;
CREATE POLICY "Bookings viewable by owner and admin" ON ritual_bookings 
    FOR SELECT USING (auth.uid() = user_id OR auth.uid() = assigned_admin_id OR public.is_admin());

-- Notifications: Viewable by owner
DROP POLICY IF EXISTS "Notifications viewable by owner" ON notifications;
CREATE POLICY "Notifications viewable by owner" ON notifications
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "System manage notifications" ON notifications;
CREATE POLICY "System manage notifications" ON notifications
    FOR ALL USING (public.is_admin());

-- 6. Helper for assigning ritual admins (Super Admin only check)
-- Handled via profiles table role update or specific ritual assignment logic in Server Actions
