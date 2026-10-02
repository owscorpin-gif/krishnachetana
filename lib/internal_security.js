import { createAdminClient, createClient } from "./supabase/server.js";

/**
 * Server-only internal security helpers.
 * Note: Do NOT add 'use server' to this file.
 */

/**
 * Persists a security event to the database using the service-role client.
 */
export async function logSecurityEventToDb(eventData) {
    try {
        const supabase = await createAdminClient();
        const { eventType, severity, userId, ipAddress, metadata } = eventData || {};

        const { error } = await supabase
            .from('security_logs')
            .insert({
                event_type: eventType,
                severity: severity || 'info',
                user_id: userId || null,
                ip_address: ipAddress || null,
                metadata: metadata || {}
            });

        if (error) console.error("[INTERNAL_SECURITY] Failed to log security event:", error.message);
    } catch (err) {
        console.error("[INTERNAL_SECURITY] logSecurityEventToDb error:", err.message);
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
        console.error("[INTERNAL_SECURITY] trackLoginAttempt error:", err.message);
        return { locked: false };
    }
}

/**
 * Resets login attempts after a successful login (Internal server-only).
 * Privileged operation - never callable directly from untrusted client actions.
 */
export async function resetLoginAttempts(email) {
    try {
        const supabase = await createAdminClient();
        await supabase
            .from('login_attempts')
            .update({ attempt_count: 0, is_locked: false, locked_at: null, unlock_at: null })
            .eq('email', email);
        return { success: true };
    } catch (err) {
        console.error("[INTERNAL_SECURITY] resetLoginAttempts error:", err.message);
        return { success: false };
    }
}

/**
 * Log geo-location information for a successful login.
 */
export async function logGeoLogin(userId, ip) {
    try {
        const supabase = await createAdminClient();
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
        console.error('[INTERNAL_SECURITY] Geo login log error:', err.message);
        return false;
    }
}

/**
 * Detect suspicious behavior based on recent activity.
 */
export async function detectSuspiciousActivity(email, ip) {
    try {
        const supabase = await createAdminClient();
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
        console.error('[INTERNAL_SECURITY] Suspicious detection error:', err.message);
        return false;
    }
}
