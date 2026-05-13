"use server";

import { createClient, createAdminClient } from "@/lib/supabase/server";
import { secureHandleError } from "@/lib/api_security";

/**
 * Persists a security event to the database.
 */
export async function logSecurityEventToDb(eventData) {
    const supabase = await createAdminClient();
    const { eventType, severity, userId, ipAddress, metadata } = eventData;

    try {
        const { error } = await supabase
            .from('security_logs')
            .insert({
                event_type: eventType,
                severity: severity || 'info',
                user_id: userId,
                ip_address: ipAddress,
                metadata: metadata || {}
            });

        if (error) console.error("Failed to log security event:", error);
    } catch (err) {
        return await secureHandleError(err, { eventType: 'LOG_SECURITY_EVENT_TO_DB_ERROR', eventData });
    }
}

/**
 * Tracks a failed login attempt and locks the account if limit reached.
 */
export async function trackLoginAttempt(email, ipAddress) {
    const supabase = await createClient();
    const MAX_ATTEMPTS = 5;
    const LOCK_DURATION_MINS = 30;

    try {
        // 1. Get current attempt status
        const { data: attempt, error: fetchError } = await supabase
            .from('login_attempts')
            .select('*')
            .eq('email', email)
            .single();

        if (fetchError && fetchError.code !== 'PGRST116') throw fetchError;

        let currentCount = (attempt?.attempt_count || 0) + 1;
        let isLocked = attempt?.is_locked || false;
        let lockedAt = attempt?.locked_at;
        let unlockAt = attempt?.unlock_at;

        // Check if currently locked
        if (isLocked && new Date(unlockAt) > new Date()) {
            return { locked: true, unlockAt };
        }

        // 2. Lock if threshold reached
        if (currentCount >= MAX_ATTEMPTS) {
            isLocked = true;
            lockedAt = new Date().toISOString();
            unlockAt = new Date(Date.now() + LOCK_DURATION_MINS * 60 * 1000).toISOString();

            await logSecurityEventToDb({
                eventType: 'ACCOUNT_LOCKED',
                severity: 'high',
                ipAddress,
                metadata: { email, attempts: currentCount }
            });
        }

        // 3. Upsert attempt count
        await supabase
            .from('login_attempts')
            .upsert({
                email,
                attempt_count: currentCount,
                last_attempt_at: new Date().toISOString(),
                is_locked: isLocked,
                locked_at: lockedAt,
                unlock_at: unlockAt
            }, { onConflict: 'email' });

        return { locked: isLocked, unlockAt };
    } catch (err) {
        return await secureHandleError(err, { eventType: 'TRACK_LOGIN_ATTEMPT_ERROR', email });
    }
}

/**
 * Resets login attempts after a successful login.
 */
export async function resetLoginAttempts(email) {
    const supabase = await createAdminClient();
    try {
        await supabase
            .from('login_attempts')
            .update({ attempt_count: 0, is_locked: false, locked_at: null, unlock_at: null })
            .eq('email', email);
    } catch (err) {
        return await secureHandleError(err, { eventType: 'RESET_LOGIN_ATTEMPTS_ERROR', email });
    }
}
/**
 * Unblocks an IP address.
 */
export async function unblockIp(ip) {
    const supabase = await createClient();
    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Unauthorized");

        const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
        if (profile?.role !== 'admin' && profile?.role !== 'super_admin') throw new Error("Unauthorized");

        await supabase
            .from('blocked_ips')
            .delete()
            .eq('ip_address', ip);
        return { success: true };
    } catch (err) {
        return await secureHandleError(err, { eventType: 'UNBLOCK_IP_ERROR', ip });
    }
}

/**
 * Manually unlocks a user account.
 */
export async function unlockAccount(email) {
    const supabase = await createClient();
    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Unauthorized");

        const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
        if (profile?.role !== 'admin' && profile?.role !== 'super_admin') throw new Error("Unauthorized");

        await supabase
            .from('login_attempts')
            .update({ attempt_count: 0, is_locked: false, locked_at: null, unlock_at: null })
            .eq('email', email);
        return { success: true };
    } catch (err) {
        return await secureHandleError(err, { eventType: 'UNLOCK_ACCOUNT_ERROR', email });
    }
}

/**
 * Checks if an IP is persistently blocked.
 */
export async function isIpBlockedFromDb(ip) {
    const supabase = await createClient();
    try {
        const { data, error } = await supabase
            .from('blocked_ips')
            .select('id, expires_at')
            .eq('ip_address', ip)
            .single();

        if (error) return false;

        // Check expiry
        if (data.expires_at && new Date(data.expires_at) < new Date()) {
            return false;
        }

        return true;
    } catch (err) {
        await secureHandleError(err, { eventType: 'IS_IP_BLOCKED_ERROR', ip });
        return false;
    }
}

/**
 * Fetches recent security logs.
 */
export async function getSecurityLogs(limit = 50) {
    const supabase = await createClient();
    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return [];

        const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
        if (profile?.role !== 'admin' && profile?.role !== 'super_admin') return [];

        const { data, error } = await supabase
            .from('security_logs')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(limit);
        return data || [];
    } catch (err) {
        return [];
    }
}

/**
 * Fetches all currently blocked IPs.
 */
export async function getBlockedIps() {
    const supabase = await createClient();
    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return [];

        const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
        if (profile?.role !== 'admin' && profile?.role !== 'super_admin') return [];

        const { data, error } = await supabase
            .from('blocked_ips')
            .select('*')
            .order('blocked_at', { ascending: false });
        return data || [];
    } catch (err) {
        return [];
    }
}

/**
 * Fetches all recorded login attempts (locks).
 */
export async function getLoginAttempts() {
    const supabase = await createClient();
    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return [];

        const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
        if (profile?.role !== 'admin' && profile?.role !== 'super_admin') return [];

        const { data, error } = await supabase
            .from('login_attempts')
            .select('*')
            .order('last_attempt_at', { ascending: false });
        return data || [];
    } catch (err) {
        return [];
    }
}
/**
 * Fetches all active sessions for monitoring.
 */
export async function getActiveSessions(limit = 100) {
    const supabase = await createClient();
    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return [];

        const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
        if (profile?.role !== 'admin' && profile?.role !== 'super_admin') return [];

        const { data, error } = await supabase
            .from('user_sessions')
            .select('*, profiles(full_name, email)')
            .eq('is_revoked', false)
            .order('last_active_at', { ascending: false })
            .limit(limit);

        if (!data) return [];

        // Enrich with suspicious score
        const sessionsWithScores = await Promise.all(data.map(async (session) => {
            const score = await getSuspiciousScore(session.user_id);
            return { ...session, suspicious_score: score };
        }));

        return sessionsWithScores;
    } catch (err) {
        return [];
    }
};

// --- Advanced Security Functions ---

/**
 * Log geo-location information for a successful login.
 */
export async function logGeoLogin(userId, ip) {
    try {
        const supabase = await createAdminClient();
        // Mock geo lookup - in production replace with real API call
        const location = ip ? `Location for ${ip}` : 'Unknown';
        await supabase.from('security_logs').insert({
            event_type: 'GEO_LOGIN',
            severity: 'info',
            user_id: userId,
            ip_address: ip,
            metadata: { location }
        });
        return true;
    } catch (err) {
        console.error('Geo login log error:', err);
        return false;
    }
}

/**
 * Detect suspicious behavior based on recent activity.
 */
export async function detectSuspiciousActivity(email, ip) {
    try {
        const supabase = await createAdminClient();
        // Simple heuristic: if IP changes within short time or many failed attempts
        const { data: attempts } = await supabase
            .from('login_attempts')
            .select('*')
            .eq('email', email)
            .order('last_attempt_at', { ascending: false })
            .limit(5);
        
        const recentIps = attempts?.map(a => a.ip_address) || [];
        const ipChanges = recentIps.filter(i => i && i !== ip).length;
        
        if (ipChanges > 2) {
            await supabase.from('security_logs').insert({
                event_type: 'SUSPICIOUS_IP_CHANGE',
                severity: 'high',
                ip_address: ip,
                metadata: { email, recentIps }
            });
            return true;
        }
        return false;
    } catch (err) {
        console.error('Suspicious detection error:', err);
        return false;
    }
}

/**
 * Calculates a suspicious behavior score (0-100) for a user.
 * Higher score means more suspicious.
 */
export async function getSuspiciousScore(userId) {
    const supabase = await createClient();
    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return 0;

        const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
        if (profile?.role !== 'admin' && profile?.role !== 'super_admin') return 0;

        // 1. Check for significant IP changes
        const { count: ipChanges } = await supabase
            .from('security_logs')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', userId)
            .eq('event_type', 'SUSPICIOUS_IP_CHANGE');

        // 2. Check for revoked sessions
        const { count: revokedSessions } = await supabase
            .from('user_sessions')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', userId)
            .eq('is_revoked', true);

        // 3. Check for account locks
        const { data: attempts } = await supabase
            .from('login_attempts')
            .select('*')
            .limit(1); // just need to existence of locks

        let score = 0;
        if (ipChanges) score += ipChanges * 20;
        if (revokedSessions) score += revokedSessions * 15;

        return Math.min(score, 100);
    } catch (err) {
        console.error('Score calc error:', err);
        return 0;
    }
}

/**
 * Send email notification for security events (e.g., password change).
 */
export async function sendSecurityEmail(email, type) {
    try {
        // Placeholder: integrate with Resend or other email service later
        console.log(`Sending ${type} email to ${email}`);
        // Could call an email API here
        return true;
    } catch (err) {
        console.error('Email alert error:', err);
        return false;
    }
}
