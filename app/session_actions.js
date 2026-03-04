"use server";

import { createClient } from "@/lib/supabase/server";
import { logSecurityEventToDb } from "./security_actions";
import { secureHandleError } from "@/lib/api_security";

/**
 * Records a new session and enforces the limit of 2 concurrent sessions.
 */
export async function recordSession(userId, sessionId, deviceInfo, ip) {
    const supabase = await createClient();
    const SESSION_LIMIT = 2;

    try {
        // 1. Get current active sessions for the user
        const { data: activeSessions, error: fetchError } = await supabase
            .from('user_sessions')
            .select('*')
            .eq('user_id', userId)
            .eq('is_revoked', false)
            .order('created_at', { ascending: true }); // Oldest first

        if (fetchError) throw fetchError;

        // 2. Check if device is new for this user (historical check)
        const fingerprint = deviceInfo + '-' + ip;
        const { count: historicalCount } = await supabase
            .from('user_sessions')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', userId)
            .or(`device_fingerprint.eq.${fingerprint},device_info.eq.${deviceInfo}`);

        const isNewDevice = historicalCount === 0;

        if (isNewDevice) {
            // In a real app, we'd fetch the user's email and send an alert
            await logSecurityEventToDb({
                eventType: 'NEW_DEVICE_LOGIN',
                severity: 'info',
                userId,
                ipAddress: ip,
                metadata: { deviceInfo, ip, timestamp: new Date().toISOString() }
            });
            console.log(`[ALERT] New device detected for user ${userId}: ${deviceInfo}`);
        }

        // 3. Enforce session limit
        if (activeSessions.length >= SESSION_LIMIT) {
            // Revoke the oldest session(s)
            const sessionsToRevoke = activeSessions.slice(0, (activeSessions.length - SESSION_LIMIT) + 1);

            for (const oldSession of sessionsToRevoke) {
                await supabase
                    .from('user_sessions')
                    .update({ is_revoked: true })
                    .eq('id', oldSession.id);
            }

            await logSecurityEventToDb({
                eventType: 'SESSION_REVOKED_SHARING_LIMIT',
                severity: 'medium',
                userId,
                ipAddress: ip,
                metadata: { revokedCount: sessionsToRevoke.length, newSessionId: sessionId }
            });
        }

        // 4. Record the new session (upsert to update last_active if same session_id)
        const { error: insertError } = await supabase
            .from('user_sessions')
            .upsert({
                user_id: userId,
                session_id: sessionId,
                device_info: deviceInfo,
                device_fingerprint: fingerprint,
                ip_address: ip,
                is_revoked: false,
                last_active_at: new Date().toISOString()
            }, { onConflict: 'session_id' });

        if (insertError) throw insertError;

        return { success: true };
    } catch (err) {
        return await secureHandleError(err, { eventType: 'RECORD_SESSION_ERROR', userId });
    }
}

/**
 * Checks if a specific session is still valid (not revoked).
 */
export async function isSessionValid(sessionId) {
    const supabase = await createClient();
    try {
        const { data, error } = await supabase
            .from('user_sessions')
            .select('is_revoked')
            .eq('session_id', sessionId)
            .single();

        if (error) return true; // Default to true if not found in our tracking
        return !data.is_revoked;
    } catch (err) {
        await secureHandleError(err, { eventType: 'IS_SESSION_VALID_ERROR', sessionId });
        return true;
    }
}
