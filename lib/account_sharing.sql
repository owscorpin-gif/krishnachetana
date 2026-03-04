-- Account Sharing Prevention Infrastructure

-- 1. User Sessions Table
CREATE TABLE IF NOT EXISTS user_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL, -- Link to auth.users
    session_id TEXT UNIQUE NOT NULL, -- Supabase session ID
    device_info TEXT, -- User agent or device description
    device_fingerprint TEXT, -- Simplified hash of device info
    ip_address TEXT,
    is_revoked BOOLEAN DEFAULT FALSE,
    last_active_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for performance
CREATE INDEX idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX idx_user_sessions_session_id ON user_sessions(session_id);

-- --- RLS Policies ---

-- Admins can view all sessions
ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can view all user sessions" ON user_sessions
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
    );

-- Users can view their own sessions
CREATE POLICY "Users can view their own sessions" ON user_sessions
    FOR SELECT USING (auth.uid() = user_id);

-- Users can revoke their own sessions
CREATE POLICY "Users can revoke their own sessions" ON user_sessions
    FOR UPDATE USING (auth.uid() = user_id);
