"use client";

import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { sanitizeInput } from "@/lib/api_security";
import { logClientSecurityEvent } from "@/app/security_actions";
import { recordSession } from "@/app/session_actions";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [profile, setProfile] = useState(null);
    const [enrollments, setEnrollments] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const fetchingUserIdRef = useRef(null);
    const router = useRouter();
    const AUTH_VERSION = "2.0.0-ssr-rbac";

    const normalizeEmail = (email) => email?.trim().toLowerCase();

    const fetchProfileData = async (userId, bypassLock = false) => {
        if (!userId) return;
        if (!bypassLock && fetchingUserIdRef.current === userId) return;

        try {
            fetchingUserIdRef.current = userId;
            // 1. Fetch Profile
            const { data: profileData, error: profileError } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', userId)
                .single();

            if (profileError) throw profileError;
            setProfile(profileData);

            // 2. Fetch Enrollments to determine Paid status
            const { data: enrollData, error: enrollError } = await supabase
                .from('enrollments')
                .select('course_id, status')
                .eq('user_id', userId)
                .eq('status', 'active');

            if (enrollError) throw enrollError;
            setEnrollments(enrollData || []);

        } catch (err) {
            // Suppress AbortError which is usually transient during auth state syncing
            if (err.name === 'AbortError' || err.message?.includes('Lock broken')) {
                console.warn("[AUTH] Sync lock interrupted (transient):", err.message);
            } else {
                console.error("Error fetching auth data:", err.message);
            }
        } finally {
            fetchingUserIdRef.current = null;
        }
    };
    const refreshProfile = async () => {
        if (user) {
            // Bypass the lock for manual refreshes to ensure we get latest data
            await fetchProfileData(user.id, true);
        }
    };

    useEffect(() => {
        // Handle session and profile purely via onAuthStateChange to avoid
        // concurrent lock contention from redundant initAuth() calls.
        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
            try {
                const currentUser = session?.user ?? null;
                setUser(currentUser);

                if (currentUser) {
                    await fetchProfileData(currentUser.id);

                    // Record session for account sharing prevention (non-blocking in background)
                    if (event === 'SIGNED_IN' && session) {
                        try {
                            let sid = typeof document !== 'undefined' ? document.cookie.split('; ').find(row => row.startsWith('kc_session_id='))?.split('=')[1] : null;
                            if (!sid && typeof crypto !== 'undefined') {
                                sid = crypto.randomUUID();
                                const isSecure = typeof window !== 'undefined' && window.location.protocol === 'https:';
                                document.cookie = `kc_session_id=${sid}; path=/; max-age=${60 * 60 * 24 * 30}; SameSite=Lax${isSecure ? '; Secure' : ''}`;
                            }

                            if (sid) {
                                recordSession(
                                    currentUser.id,
                                    sid,
                                    navigator.userAgent,
                                    'client-side'
                                ).catch(sessErr => console.warn("[AUTH] Session record warning:", sessErr));
                            }
                        } catch (sErr) {
                            console.warn("[AUTH] Session setup warning:", sErr);
                        }
                    }
                } else {
                    setProfile(null);
                    setEnrollments([]);
                }

                // Protective redirect for specific events
                if (event === 'PASSWORD_RECOVERY') {
                    router.push('/reset-password');
                } else if (event === 'SIGNED_OUT') {
                    setUser(null);
                    setProfile(null);
                    setEnrollments([]);
                }
            } catch (authErr) {
                console.error("[AUTH] Error in onAuthStateChange handler:", authErr);
            } finally {
                setIsLoading(false);
            }
        });

        // Invalidate BFCache on back-button navigation
        const handlePageShow = (event) => {
            if (event.persisted) {
                // Page was restored from back-forward cache; force hard reload to re-verify authentication
                window.location.reload();
            }
        };
        window.addEventListener('pageshow', handlePageShow);

        return () => {
            subscription.unsubscribe();
            window.removeEventListener('pageshow', handlePageShow);
        };
    }, []);

    // --- Authentication Actions ---

    const login = async (email, password) => {
        try {
            const normalizedEmail = normalizeEmail(email);
            const sEmail = sanitizeInput(normalizedEmail);

            // 1. Authenticate with Supabase
            const { data, error } = await supabase.auth.signInWithPassword({ email: sEmail, password });

            if (error) {
                try {
                    await logClientSecurityEvent('CLIENT_AUTH_ERROR', { email: sEmail });
                } catch (secErr) {
                    // non-critical
                }
                return { data: null, error };
            }

            // 2. Establish session ID and record session proactively
            if (data?.user) {
                setUser(data.user);
                let sid = typeof document !== 'undefined' ? document.cookie.split('; ').find(row => row.startsWith('kc_session_id='))?.split('=')[1] : null;
                if (!sid && typeof crypto !== 'undefined') {
                    sid = crypto.randomUUID();
                    const isSecure = typeof window !== 'undefined' && window.location.protocol === 'https:';
                    document.cookie = `kc_session_id=${sid}; path=/; max-age=${60 * 60 * 24 * 30}; SameSite=Lax${isSecure ? '; Secure' : ''}`;
                }

                if (sid) {
                    try {
                        await recordSession(
                            data.user.id,
                            sid,
                            typeof navigator !== 'undefined' ? navigator.userAgent : 'client-login',
                            'client-side'
                        );
                    } catch (secErr) {
                        console.warn("[AUTH] Session record error during login:", secErr);
                    }
                }

                // Immediately sync profile so role-based redirects are instant
                await fetchProfileData(data.user.id, true);
            }

            // 3. Post-login security logging via server-validated action (Non-blocking)
            try {
                await logClientSecurityEvent('CLIENT_LOGIN_SUCCESS', { email: sEmail });
            } catch (secErr) {
                console.warn("[AUTH] Post-login security logging failed (non-critical):", secErr.message);
            }

            return { data, error: null };
        } catch (err) {
            console.error("Auth Exception in login():", err);
            return { data: null, error: { message: "Something went wrong. Please try again.", rawError: err } };
        }
    };

    const signup = async (name, email, password) => {
        try {
            const sName = sanitizeInput(name);
            const normalizedEmail = normalizeEmail(email);
            const sEmail = sanitizeInput(normalizedEmail);

            const options = {
                data: {
                    full_name: sName,
                    avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${email}`
                }
            };

            const { data, error } = await supabase.auth.signUp({
                email: sEmail,
                password,
                options
            });
            if (error) return { data: null, error };
            return { data, error: null, confirmationRequired: !data.session };
        } catch (err) {
            console.error("Signup Exception:", err);
            return { data: null, error: { message: "Something went wrong. Please try again." } };
        }
    };

    const signInWithGoogle = async () => {
        try {
            const { data, error } = await supabase.auth.signInWithOAuth({
                provider: 'google',
                options: {
                    redirectTo: `${window.location.origin}/auth/callback`
                }
            });
            return { data, error };
        } catch (err) {
            console.error("OAuth Exception:", err);
            return { data: null, error: { message: "Something went wrong. Please try again." } };
        }
    };

    const sendOtp = async (email) => {
        try {
            const normalizedEmail = normalizeEmail(email);
            console.log(`[AUTH] Sending OTP to: "${normalizedEmail}"`);
            const { data, error } = await supabase.auth.signInWithOtp({
                email: normalizedEmail,
                options: {
                    emailRedirectTo: `${window.location.origin}/auth/callback`,
                    shouldCreateUser: false
                }
            });
            if (error) {
                console.error("[AUTH] Supabase OTP error:", error);
                return { success: false, error: error.message, rawError: error };
            }
            return { success: true };
        } catch (err) {
            console.error("[AUTH] OTP Exception:", err);
            return { success: false, error: "Authentication service error. Please check your connection.", rawError: err };
        }
    };

    const verifyOtp = async (email, token, type = 'magiclink') => {
        try {
            const normalizedEmail = normalizeEmail(email);
            console.log(`[AUTH] Verifying OTP for: "${normalizedEmail}" (length: ${normalizedEmail?.length}), Type: ${type}, Token Length: ${token?.length}`);
            
            let { data, error } = await supabase.auth.verifyOtp({
                email: normalizedEmail,
                token,
                type
            });

            // Fallback: If 'email' type fails, try 'magiclink' type because sometimes Supabase links 
            // the OTP code to the magiclink type depending on the email template context.
            if (error && type === 'email' && error.message.includes('Token has expired or is invalid')) {
                console.log(`[AUTH] Verification failed with type 'email'. Retrying with type 'magiclink'...`);
                const retryRes = await supabase.auth.verifyOtp({
                    email: normalizedEmail,
                    token,
                    type: 'magiclink'
                });
                data = retryRes.data;
                error = retryRes.error;
            }

            if (error) throw error;
            return { success: true, user: data.user };
        } catch (err) {
            console.error("Verify OTP Exception:", err);
            return { success: false, error: "Something went wrong. Please try again." };
        }
    };

    const resetPassword = async (email) => {
        try {
            const normalizedEmail = normalizeEmail(email);
            const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
                redirectTo: `${window.location.origin}/reset-password`,
            });
            if (error) return { success: false, error };
            return { success: true };
        } catch (err) {
            console.error("Reset Password Exception:", err);
            return { success: false, error: { message: "Something went wrong. Please try again." } };
        }
    };
    // Change password and send security email notification
    const changePassword = async (newPassword) => {
        try {
            const { data, error } = await supabase.auth.updateUser({ password: newPassword });
            if (error) {
                return { success: false, error };
            }
            // Send email notification (placeholder)
            if (profile?.email) {
                await sendSecurityEmail(profile.email, 'PASSWORD_CHANGE');
            }
            return { success: true };
        } catch (err) {
            console.error('Change password error:', err);
            return { success: false, error: err };
        }
    };
    const logout = async () => {
        try {
            // 1. Immediately nullify in-memory state so UI updates instantly
            setUser(null);
            setProfile(null);
            setEnrollments([]);

            // 2. Clear all browser storage synchronously
            if (typeof window !== 'undefined') {
                try {
                    localStorage.clear();
                    sessionStorage.clear();
                } catch (e) {}

                // Manually expire all client-accessible cookies
                try {
                    const cookies = document.cookie.split(";");
                    for (let i = 0; i < cookies.length; i++) {
                        const cookie = cookies[i];
                        const eqPos = cookie.indexOf("=");
                        const name = eqPos > -1 ? cookie.substr(0, eqPos).trim() : cookie.trim();
                        if (name) {
                            document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0; SameSite=Lax`;
                            document.cookie = `${name}=; path=/; domain=${window.location.hostname}; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0; SameSite=Lax`;
                        }
                    }
                } catch (cErr) {}
            }

            // 3. Supabase Client-side signOut (unscoped to clear all SSR tokens)
            try {
                await supabase.auth.signOut();
            } catch (authErr) {
                console.warn("[LOGOUT] Client signOut warning:", authErr);
            }

            // 4. Call server-side signout to revoke session in DB and purge server cookies
            try {
                await fetch('/api/auth/signout', {
                    method: 'POST',
                    cache: 'no-store',
                    credentials: 'include'
                });
            } catch (netErr) {
                console.warn("[LOGOUT] Server signout call warning:", netErr);
            }
        } catch (err) {
            console.error("SignOut Exception:", err);
        } finally {
            setUser(null);
            setProfile(null);
            setEnrollments([]);
            if (typeof window !== 'undefined') {
                const isAdminRoute = window.location.pathname.startsWith('/admin') || window.location.pathname.startsWith('/superadmin');
                const target = isAdminRoute ? '/admin/login?signed_out=true' : '/login?signed_out=true';
                window.location.replace(target);
            }
        }
    };

    // --- RBAC Helpers ---

    const roles = {
        isGuest: !user,
        isFreeUser: !!user && enrollments.length === 0 && profile?.role !== 'admin' && profile?.role !== 'super_admin',
        isPaidUser: !!user && enrollments.length > 0 && profile?.role !== 'admin' && profile?.role !== 'super_admin',
        isAdmin: profile?.role === 'admin' || profile?.role === 'super_admin' || (Array.isArray(profile?.admin_access) && profile.admin_access.length > 0),
        isSuperAdmin: profile?.role === 'super_admin',
        adminAccess: profile?.admin_access || []
    };

    const isEnrolledIn = (courseId) => {
        return enrollments.some(e => e.course_id === courseId);
    };

    return (
        <AuthContext.Provider value={{
            user,
            profile,
            setProfile,
            enrollments,
            isLoading,
            ...roles,
            isEnrolledIn,
            login,
            signup,
            logout,
            signInWithGoogle,
            sendOtp,
            verifyOtp,
            resetPassword,
            refreshProfile,
            // Legacy aliases for backward compatibility if needed
            sendAdminOtp: sendOtp,
            verifyAdminOtp: verifyOtp
        }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
};
