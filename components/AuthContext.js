"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        // Check for active session
        const getSession = async () => {
            const { data: { session } } = await supabase.auth.getSession();
            if (session) {
                setUser(session.user);
            }
            setIsLoading(false);
        };

        getSession();

        // Listen for auth state changes
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setUser(session?.user ?? null);
            setIsLoading(false);
        });

        // --- Admin Inactivity Logout Logic ---
        let logoutTimer;
        const INACTIVITY_LIMIT = 30 * 60 * 1000; // 30 minutes

        const resetTimer = () => {
            if (logoutTimer) clearTimeout(logoutTimer);

            // Only set timer if user is logged in AND is an admin
            // We check metadata directly to be safe
            if (user?.user_metadata?.is_admin === true) {
                logoutTimer = setTimeout(() => {
                    console.log("Admin inactivity detected. Logging out...");
                    logout();
                }, INACTIVITY_LIMIT);
            }
        };

        // Events to listen for activity
        const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];

        if (user?.user_metadata?.is_admin === true) {
            events.forEach(event => document.addEventListener(event, resetTimer));
            resetTimer(); // Start initial timer
        }

        return () => {
            subscription.unsubscribe();
            if (logoutTimer) clearTimeout(logoutTimer);
            events.forEach(event => document.removeEventListener(event, resetTimer));
        };
    }, [user]); // Re-run when user changes to catch admin status

    const login = async (email, password, redirectPath = "/dashboard") => {
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
        });

        if (error) throw error;

        if (redirectPath) {
            router.push(redirectPath);
        }
        return { data, error };
    };

    const signup = async (name, email, password) => {
        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: {
                    full_name: name,
                    avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${email}`
                }
            }
        });

        if (error) throw error;

        // If session is null, Supabase requires email confirmation
        if (!data.session) {
            return { confirmationRequired: true };
        }

        router.push("/dashboard");
        return { confirmationRequired: false };
    };

    // --- Admin OTP Methods ---

    const sendAdminOtp = async (email) => {
        const { error } = await supabase.auth.signInWithOtp({
            email,
            options: {
                shouldCreateUser: false, // OTP only for existing admins
                emailRedirectTo: window.location.origin + '/admin/dashboard'
            }
        });
        if (error) throw error;
        return true;
    };

    const verifyAdminOtp = async (email, token) => {
        const { data, error } = await supabase.auth.verifyOtp({
            email,
            token,
            type: 'magiclink' // Or 'signup'/'invite'/'recovery' depending on supabase config
        });

        // Wait, for code-based OTP it's usually 'email' or 'sms'
        // But signInWithOtp often uses magic links unless configured for codes.
        // Let's use 'email' type which covers the 6-digit code if enabled.
        const verifyResult = await supabase.auth.verifyOtp({
            email,
            token,
            type: 'email'
        });

        if (verifyResult.error) throw verifyResult.error;

        // Ensure the verified user is actually an admin
        if (verifyResult.data.user?.user_metadata?.is_admin !== true) {
            await logout();
            throw new Error("Access Denied: You do not have Admin privileges.");
        }

        router.push("/admin/dashboard");
        return verifyResult.data;
    };

    const logout = async () => {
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
