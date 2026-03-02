"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const router = useRouter();
    const AUTH_VERSION = "1.2.0-real-auth";
    const USE_MOCK_AUTH = false; // Mock mode disabled as requested

    // Helper to check if Supabase is reachable without triggering SDK overlays
    const checkConnectivity = async () => {
        if (USE_MOCK_AUTH) return true; // Always "reachable" in mock mode
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 3000); // 3 second timeout

            const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/health`, {
                method: 'GET',
                signal: controller.signal,
                cache: 'no-store'
            });

            clearTimeout(timeoutId);
            return response.ok;
        } catch (err) {
            console.warn("Connectivity check failed:", err.message);
            return false;
        }
    };

    useEffect(() => {
        // Check for active session
        const getSession = async () => {
            if (USE_MOCK_AUTH) {
                const mockSession = localStorage.getItem('mock_admin_session');
                if (mockSession) {
                    setUser(JSON.parse(mockSession));
                }
                setIsLoading(false);
                return;
            }
            const { data: { session } } = await supabase.auth.getSession();
            if (session) {
                setUser(session.user);
            }
            setIsLoading(false);
        };

        getSession();

        if (!USE_MOCK_AUTH) {
            const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
                setUser(session?.user ?? null);
                setIsLoading(false);
            });

            return () => {
                subscription.unsubscribe();
            };
        }
    }, []); // Only run on mount to set up session and listener

    useEffect(() => {
        // --- Admin Inactivity Logout Logic ---
        if (USE_MOCK_AUTH) return; // Disable inactivity for mock mode maintenance

        let logoutTimer;
        const INACTIVITY_LIMIT = 30 * 60 * 1000; // 30 minutes

        const resetTimer = () => {
            if (logoutTimer) clearTimeout(logoutTimer);
            if (user?.user_metadata?.is_admin === true) {
                logoutTimer = setTimeout(() => {
                    console.log("Admin inactivity detected. Logging out...");
                    logout();
                }, INACTIVITY_LIMIT);
            }
        };

        const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];

        if (user?.user_metadata?.is_admin === true) {
            events.forEach(event => document.addEventListener(event, resetTimer));
            resetTimer(); // Start initial timer
        }

        return () => {
            if (logoutTimer) clearTimeout(logoutTimer);
            events.forEach(event => document.removeEventListener(event, resetTimer));
        };
    }, [user]); // Re-run when user changes to manage timers

    const login = async (email, password, redirectPath = "/dashboard") => {
        try {
            if (USE_MOCK_AUTH) {
                // Mock Admin Credentials
                if (email === 'syamacandradas.nrsm@gmail.com' && password === 'admin123') {
                    const mockUser = {
                        id: 'mock-admin-id',
                        email: email,
                        user_metadata: {
                            full_name: 'Admin (Maintenance Mode)',
                            is_admin: true
                        }
                    };
                    setUser(mockUser);
                    localStorage.setItem('mock_admin_session', JSON.stringify(mockUser));
                    if (redirectPath) router.push(redirectPath);
                    return { data: { user: mockUser }, error: null };
                }
                return { data: null, error: { message: "Invalid credentials (Mock Mode Active)" } };
            }

            // Check connectivity BEFORE calling SDK to avoid SDK-triggered Dev Overlays
            const isReachable = await checkConnectivity();
            if (!isReachable) {
                return {
                    data: null,
                    error: { message: "Network Error: Could not reach the authentication server. Please check your internet or Supabase project status." }
                };
            }

            const response = await supabase.auth.signInWithPassword({
                email,
                password,
            }).catch(fetchErr => {
                return { error: { message: "Failed to fetch. Please check your connection." } };
            });

            const { data, error } = response || { error: { message: "Authentication failed" } };

            if (error) {
                return { data: null, error };
            }

            if (redirectPath) {
                router.push(redirectPath);
            }
            return { data, error: null };
        } catch (err) {
            console.error("Login critical catch:", err);
            return { data: null, error: { message: err.message || "An unexpected error occurred." } };
        }
    };

    const signup = async (name, email, password) => {
        try {
            const isReachable = await checkConnectivity();
            if (!isReachable) {
                return {
                    data: null,
                    error: { message: "Network Error: Could not reach the authentication server." }
                };
            }

            const response = await supabase.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        full_name: name,
                        avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${email}`
                    }
                }
            }).catch(fetchErr => {
                return { error: { message: "Failed to fetch. Please check your connection." } };
            });

            const { data, error } = response || { error: { message: "Signup failed" } };

            if (error) {
                return { data: null, error };
            }

            // If session is null, Supabase requires email confirmation
            if (!data.session) {
                return { data, error: null, confirmationRequired: true };
            }

            router.push("/dashboard");
            return { data, error: null, confirmationRequired: false };
        } catch (err) {
            console.error("Signup critical catch:", err);
            return { data: null, error: { message: err.message || "An unexpected error occurred." } };
        }
    };

    // --- Admin OTP Methods ---

    const sendAdminOtp = async (email) => {
        try {
            const isReachable = await checkConnectivity();
            if (!isReachable) {
                return { success: false, error: "Network Error: Could not reach the authentication server. Use Password login fallback instead." };
            }

            // Explicitly handle potential fetch failures before they trigger dev overlay
            const response = await supabase.auth.signInWithOtp({
                email,
                options: {
                    shouldCreateUser: false,
                    emailRedirectTo: window.location.origin + '/admin/dashboard'
                }
            }).catch(fetchErr => {
                // This catch handles network-level errors (like Failed to fetch) 
                // BEFORE they bubble up to the main try/catch which Next.js might overlay
                return { error: { message: fetchErr.message || "Network error. Please use password login." } };
            });

            const { error } = response || { error: { message: "Unknown error" } };

            if (error) {
                console.error("Supabase signInWithOtp error:", error);
                const errorMsg = error.message || (typeof error === 'object' ? JSON.stringify(error) : String(error));
                return { success: false, error: errorMsg };
            }
            return { success: true };
        } catch (err) {
            console.error("sendAdminOtp critical catch:", err);
            return { success: false, error: err.message || "An unexpected error occurred." };
        }
    };

    const verifyAdminOtp = async (email, token) => {
        try {
            // 'magiclink' type covers the 6-digit numeric OTP code sent via email
            const { data, error } = await supabase.auth.verifyOtp({
                email,
                token,
                type: 'magiclink'
            });

            if (error) {
                console.error("Supabase verifyOtp error:", error);
                const errorMsg = error.message || (typeof error === 'object' ? JSON.stringify(error) : String(error));
                return { success: false, error: errorMsg };
            }

            // Ensure the verified user is actually an admin
            if (data.user?.user_metadata?.is_admin !== true) {
                await logout();
                return { success: false, error: "Access Denied: You do not have Admin privileges." };
            }

            router.push("/admin/dashboard");
            return { success: true, user: data.user };
        } catch (err) {
            console.error("verifyAdminOtp caught error:", err);
            return { success: false, error: err.message || "An unexpected error occurred." };
        }
    };

    const logout = async () => {
        if (USE_MOCK_AUTH) {
            localStorage.removeItem('mock_admin_session');
            setUser(null);
            router.push("/");
            return;
        }
        const { error } = await supabase.auth.signOut();
        if (error) console.error("Logout error:", error.message);
        setUser(null);
        router.push("/");
    };

    const isAdmin = !!(user?.user_metadata?.is_admin === true);

    return (
        <AuthContext.Provider value={{
            user,
            isAdmin,
            isLoading,
            login,
            signup,
            logout,
            sendAdminOtp,
            verifyAdminOtp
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
