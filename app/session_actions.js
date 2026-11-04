"use server";

import { createClient, createAdminClient } from "@/lib/supabase/server";
import { logSecurityEventToDb } from "@/lib/internal_security";
import { secureHandleError } from "@/lib/api_security";
import { headers } from "next/headers";

/**
 * Records a new session and enforces the limit of 2 concurrent sessions.
 * Binds session records to authenticated getUser() on the server.
 */
export async function recordSession(userIdOrSessionId, sessionIdParam, deviceInfoParam, ipParam) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();

        if (authError || !user) {
            return { success: false, error: "Unauthorized: Active user session required." };
        }

        // Handle signature flexibility: recordSession(userId, sessionId, deviceInfo, ip) or recordSession(sessionId, deviceInfo)
        let sessionId = sessionIdParam;
        let deviceInfo = deviceInfoParam;

        if (!sessionId && typeof userIdOrSessionId === 'string') {
            sessionId = userIdOrSessionId;
            deviceInfo = sessionIdParam;
        }

        if (!sessionId || typeof sessionId !== 'string') {
            return { success: false, error: "Invalid session ID." };
        }

        // Always bind to the authenticated user ID from server-side getUser()
        const verifiedUserId = user.id;

        // Derive IP on the server
        const headerList = await headers();
        const verifiedIp = headerList.get('x-forwarded-for')?.split(',')[0]?.trim() || 
                           headerList.get('x-real-ip') || 
                           'server-recorded';

        const safeDeviceInfo = typeof deviceInfo === 'string' && deviceInfo.trim() 
            ? deviceInfo.slice(0, 255) 
            : 'Unknown Device';

        const SESSION_LIMIT = 2;

        // 1. Get current active sessions for this authenticated user
        const { data: activeSessions, error: fetchError } = await supabase
            .from('user_sessions')
            .select('*')
            .eq('user_id', verifiedUserId)
            .eq('is_revoked', false)
            .order('created_at', { ascending: true }); // Oldest first

        if (fetchError) throw fetchError;

        // 2. Check if device is new for this user
        const fingerprint = `${safeDeviceInfo}-${verifiedIp}`;
        let isNewDevice = true;
        try {
            const { count: historicalCount } = await supabase
                .from('user_sessions')
                .select('*', { count: 'exact', head: true })
                .eq('user_id', verifiedUserId)
                .or(`device_fingerprint.eq.${fingerprint},user_agent.eq.${safeDeviceInfo}`);
            
            isNewDevice = historicalCount === 0;
        } catch {
            const { count: fallbackCount } = await supabase
                .from('user_sessions')
                .select('*', { count: 'exact', head: true })
                .eq('user_id', verifiedUserId)
                .eq('user_agent', safeDeviceInfo);
            
            isNewDevice = fallbackCount === 0;
        }

        if (isNewDevice) {
            await logSecurityEventToDb({
                eventType: 'NEW_DEVICE_LOGIN',
                severity: 'info',
                userId: verifiedUserId,
                ipAddress: verifiedIp,
                metadata: { deviceInfo: safeDeviceInfo, timestamp: new Date().toISOString() }
            });
        }

        // 3. Enforce session limit - revoke oldest sessions bound to this user
        if (activeSessions && activeSessions.length >= SESSION_LIMIT) {
            const sessionsToRevoke = activeSessions.slice(0, (activeSessions.length - SESSION_LIMIT) + 1);

            for (const oldSession of sessionsToRevoke) {
                await supabase
                    .from('user_sessions')
                    .update({ is_revoked: true })
                    .eq('id', oldSession.id)
                    .eq('user_id', verifiedUserId);
            }

            await logSecurityEventToDb({
                eventType: 'SESSION_REVOKED_SHARING_LIMIT',
                severity: 'medium',
                userId: verifiedUserId,
                ipAddress: verifiedIp,
                metadata: { revokedCount: sessionsToRevoke.length, newSessionId: sessionId }
            });
        }

        // 4. Record new session bound to verified user
        const sessionData = {
            user_id: verifiedUserId,
            session_id: sessionId,
            user_agent: safeDeviceInfo,
            ip_address: verifiedIp,
            is_revoked: false,
            last_active_at: new Date().toISOString()
        };

        try {
            // Check if this session already exists to avoid ON CONFLICT constraint requirement (42P10)
            const { data: existingSession } = await supabase
                .from('user_sessions')
                .select('id')
                .eq('session_id', sessionId)
                .maybeSingle();

            if (existingSession?.id) {
                const { error: updateError } = await supabase
                    .from('user_sessions')
                    .update({ ...sessionData, device_fingerprint: fingerprint })
                    .eq('id', existingSession.id);
                if (updateError) {
                    await supabase
                        .from('user_sessions')
                        .update(sessionData)
                        .eq('id', existingSession.id);
                }
            } else {
                const { error: insertError } = await supabase
                    .from('user_sessions')
                    .insert({ ...sessionData, device_fingerprint: fingerprint });
                if (insertError) {
                    await supabase
                        .from('user_sessions')
                        .insert(sessionData);
                }
            }
        } catch (err) {
            console.warn("Session tracking non-fatal warning:", err?.message || err);
        }

        return { success: true };
    } catch (err) {
        return await secureHandleError(err, { eventType: 'RECORD_SESSION_ERROR' });
    }
}

/**
 * Checks if a specific session is still valid (not revoked).
 * FAILS CLOSED on lookup failure, missing record, or error.
 */
export async function isSessionValid(sessionId) {
    if (!sessionId || typeof sessionId !== 'string') {
        return false; // Fail closed
    }

    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        let query = supabase
            .from('user_sessions')
            .select('session_id, user_id, is_revoked')
            .eq('session_id', sessionId);

        // Bind check to authenticated user when available
        if (user) {
            query = query.eq('user_id', user.id);
        }

        const { data, error } = await query.maybeSingle();

        // Fail closed on error or missing session record
        if (error || !data) {
            return false;
        }

        return !data.is_revoked;
    } catch (err) {
        console.error("[SESSION] isSessionValid lookup error (failing closed):", err.message);
        return false; // Fail closed
    }
}

/**
 * Revokes a session.
 * Requires user authentication; authorizes sessionId ownership or admin privileges.
 */
export async function revokeSession(sessionId) {
    if (!sessionId || typeof sessionId !== 'string') {
        return { success: false, error: "Invalid session ID." };
    }

    try {
        const supabase = await createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();

        if (authError || !user) {
            return { success: false, error: "Unauthorized: Login required." };
        }

        const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .single();

        const isAdmin = profile?.role === 'admin' || profile?.role === 'super_admin';

        // Lookup target session
        const { data: targetSession, error: lookupErr } = await supabase
            .from('user_sessions')
            .select('id, user_id')
            .eq('session_id', sessionId)
            .maybeSingle();

        if (lookupErr || !targetSession) {
            return { success: false, error: "Session not found." };
        }

        // Authorize: Must be owner or admin
        if (!isAdmin && targetSession.user_id !== user.id) {
            return { success: false, error: "Forbidden: You do not have permission to revoke this session." };
        }

        const adminSupabase = await createAdminClient();
        const { error: updateErr } = await adminSupabase
            .from('user_sessions')
            .update({ is_revoked: true })
            .eq('session_id', sessionId);

        if (updateErr) throw updateErr;

        return { success: true };
    } catch (err) {
        return { success: false, error: err.message || "Failed to revoke session." };
    }
}
