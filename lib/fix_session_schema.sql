-- MIGRATION: Fix missing columns in user_sessions and security infrastructure
-- PURPOSE: Resolves continuous SYSTEM_ERROR logs caused by PGRST204 (Missing Column)

-- 1. Add missing device_fingerprint column to user_sessions
DO $$ 
BEGIN 
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name='user_sessions' AND column_name='device_fingerprint'
    ) THEN
        ALTER TABLE user_sessions ADD COLUMN device_fingerprint TEXT;
        RAISE NOTICE 'Added device_fingerprint column to user_sessions';
    END IF;
END $$;

-- 2. Ensure indexes exist for the new column
CREATE INDEX IF NOT EXISTS idx_user_sessions_fingerprint ON user_sessions(device_fingerprint);

-- 3. Verify security_logs has the metadata column (it should, but good to be safe)
DO $$ 
BEGIN 
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name='security_logs' AND column_name='metadata'
    ) THEN
        ALTER TABLE security_logs ADD COLUMN metadata JSONB DEFAULT '{}';
    END IF;
END $$;

-- 4. Enable Audit tracking visibility
COMMENT ON TABLE user_sessions IS 'Tracks active user sessions to prevent unauthorized account sharing';
