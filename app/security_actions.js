"use server";

import { createClient, createAdminClient } from "@/lib/supabase/server";
import { requireAdminOrSuperAdmin } from "@/lib/serverAuth";
import { logSecurityEventToDb } from "@/lib/internal_security";
import { secureHandleError } from "@/lib/api_security";
import { headers } from "next/headers";

/**
 * Single validated action exposed to the browser for security logging.
 * Derives user and IP strictly on the server.
 * Cannot reset attempts or modify sensitive security state.
 */
export async function logClientSecurityEvent(eventType, metadata = {}) {
    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        const headerList = await headers();
        const clientIp = headerList.get('x-forwarded-for')?.split(',')[0]?.trim() || 
                         headerList.get('x-real-ip') || 
                         'client-side';

        const ALLOWED_EVENT_TYPES = [
            'CLIENT_LOGIN_SUCCESS',
            'CLIENT_AUTH_ERROR',
            'CLIENT_NAVIGATION',
            'CLIENT_SECURITY_NOTICE'
        ];

        const safeEventType = (typeof eventType === 'string' && ALLOWED_EVENT_TYPES.includes(eventType))
            ? eventType
            : 'CLIENT_EVENT';

        // Sanitize metadata and strip attempt reset keys
        const safeMetadata = typeof metadata === 'object' && metadata !== null ? { ...metadata } : {};
        delete safeMetadata.resetAttempts;
        delete safeMetadata.is_locked;
        delete safeMetadata.attempt_count;

        await logSecurityEventToDb({
            eventType: safeEventType,
            severity: 'info',
            userId: user?.id || null,
            ipAddress: clientIp,
            metadata: safeMetadata
        });

        return { success: true };
    } catch (err) {
        console.error("logClientSecurityEvent error:", err);
        return { success: false };
    }
}

/**
 * Unblocks an IP address (Admin only).
 */
export async function unblockIp(ip) {
    try {
        const { supabase } = await requireAdminOrSuperAdmin();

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
 * Manually unlocks a user account (Admin only).
 */
export async function unlockAccount(email) {
    try {
        const { supabase } = await requireAdminOrSuperAdmin();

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
    try {
        const supabase = await createClient();
        const { data, error } = await supabase
            .from('blocked_ips')
            .select('id, expires_at')
            .eq('ip_address', ip)
            .single();

        if (error) return false;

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
 * Fetches recent security logs (Admin only).
 */
export async function getSecurityLogs(limit = 50) {
    try {
        const { supabase } = await requireAdminOrSuperAdmin();

        const { data, error } = await supabase
            .from('security_logs')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(limit);

        if (error) throw error;
        return data || [];
    } catch (err) {
        console.error("getSecurityLogs Error:", err.message);
        return [];
    }
}

/**
 * Fetches all currently blocked IPs (Admin only).
 */
export async function getBlockedIps() {
    try {
        const { supabase } = await requireAdminOrSuperAdmin();

        const { data, error } = await supabase
            .from('blocked_ips')
            .select('*')
            .order('blocked_at', { ascending: false });

        if (error) throw error;
        return data || [];
    } catch (err) {
        console.error("getBlockedIps Error:", err.message);
        return [];
    }
}

/**
 * Fetches all recorded login attempts (Admin only).
 */
export async function getLoginAttempts() {
    try {
        const { supabase } = await requireAdminOrSuperAdmin();

        const { data, error } = await supabase
            .from('login_attempts')
            .select('*')
            .order('last_attempt_at', { ascending: false });

        if (error) throw error;
        return data || [];
    } catch (err) {
        console.error("getLoginAttempts Error:", err.message);
        return [];
    }
}

/**
 * Fetches all active sessions for monitoring (Admin only).
 */
export async function getActiveSessions(limit = 100) {
    try {
        const { supabase } = await requireAdminOrSuperAdmin();

        const { data, error } = await supabase
            .from('user_sessions')
            .select('*, profiles(full_name, email)')
            .eq('is_revoked', false)
            .order('last_active_at', { ascending: false })
            .limit(limit);

        if (error || !data) return [];

        const sessionsWithScores = await Promise.all(data.map(async (session) => {
            const score = await getSuspiciousScore(session.user_id);
            return { ...session, suspicious_score: score };
        }));

        return sessionsWithScores;
    } catch (err) {
        console.error("getActiveSessions Error:", err.message);
        return [];
    }
}

/**
 * Calculates a suspicious behavior score (0-100) for a user (Admin only).
 */
export async function getSuspiciousScore(userId) {
    try {
        const { supabase } = await requireAdminOrSuperAdmin();

        // 1. IP change logs
        const { count: ipChanges } = await supabase
            .from('security_logs')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', userId)
            .eq('event_type', 'SUSPICIOUS_IP_CHANGE');

        // 2. Revoked sessions
        const { count: revokedSessions } = await supabase
            .from('user_sessions')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', userId)
            .eq('is_revoked', true);

        let score = 0;
        if (ipChanges) score += ipChanges * 20;
        if (revokedSessions) score += revokedSessions * 15;

        return Math.min(score, 100);
    } catch (err) {
        console.error('Score calc error:', err.message);
        return 0;
    }
}

/**
 * Placeholder for sending alert emails.
 */
export async function sendSecurityEmail(email, type) {
    try {
        console.log(`Sending ${type} email to ${email}`);
        return true;
    } catch (err) {
        console.error('Email alert error:', err);
        return false;
    }
}
