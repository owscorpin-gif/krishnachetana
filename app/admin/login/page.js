"use client";

import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/components/AuthContext";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/Button";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function AdminLoginPage() {
    const [email, setEmail] = useState("");
    const [otp, setOtp] = useState("");
    const [password, setPassword] = useState("");
    const [step, setStep] = useState(1); // 1: Email, 2: OTP
    const [isPasswordMode, setIsPasswordMode] = useState(true); // Default to Password mode
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [rawError, setRawError] = useState(null);
    const { login, sendAdminOtp, verifyAdminOtp, user, isAdmin } = useAuth();
    const router = useRouter();

    // If already an admin, go directly to admin dashboard
    useEffect(() => {
        const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
        const isSignedOut = params?.get('signed_out') === 'true';

        // Do not auto-redirect if admin has just signed out
        if (isSignedOut) {
            return;
        }

        if (user && isAdmin) {
            if (window.location.pathname !== '/admin/dashboard') {
                router.push("/admin/dashboard");
            }
        }
    }, [user, isAdmin, router]);

    const handleSendOTP = async (e) => {
        e.preventDefault();
        setError("");
        setIsLoading(true);

        const result = await sendAdminOtp(email);
        if (result.success) {
            setStep(2);
        } else {
            setError(result.error || "Failed to send OTP. Ensure you are an authorized Admin.");
        }
        setIsLoading(false);
    };

    const handleVerifyOTP = async (e) => {
        e.preventDefault();
        setError("");
        setIsLoading(true);

        const result = await verifyAdminOtp(email, otp, 'email');
        if (!result.success) {
            setError(result.error || "Invalid OTP code. Please try again.");
            setRawError(result.rawError);
            setIsLoading(false);
        } else {
            router.push('/admin/dashboard');
        }
    };

    const handlePasswordLogin = async (e) => {
        e.preventDefault();
        setError("");
        setIsLoading(true);

        try {
            console.log("Starting Admin Password Verification for:", email);
            const { data, error: loginError } = await login(email, password);

            if (loginError) {
                setError(loginError.message || "Invalid email or password.");
                setRawError(loginError.rawError);
                setIsLoading(false);
                return;
            }

            // Credentials verified! Check profile to route directly to appropriate dashboard
            const { data: profile } = await supabase
                .from('profiles')
                .select('role, admin_access')
                .eq('id', data.user.id)
                .single();

            const hasAdminAccess = profile?.role === 'admin' || 
                                   profile?.role === 'super_admin' || 
                                   (Array.isArray(profile?.admin_access) && profile.admin_access.length > 0);

            if (hasAdminAccess) {
                router.push("/admin/dashboard");
            } else {
                router.push("/dashboard");
            }
        } catch (err) {
            console.error("handlePasswordLogin error:", err);
            setError("Authentication service unavailable. Please try again later.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <main className="section-padding" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', backgroundColor: '#120D0A', paddingTop: 'calc(var(--nav-height) + 2rem)' }}>
            <div className="container" style={{ maxWidth: '400px' }}>
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    style={{
                        backgroundColor: '#1C1512',
                        padding: '3rem 2rem',
                        borderRadius: '20px',
                        border: '1px solid rgba(212, 168, 67, 0.2)',
                        textAlign: 'center',
                        color: 'white'
                    }}
                >
                    <div style={{
                        width: '60px',
                        height: '60px',
                        background: 'var(--gold)',
                        borderRadius: '50%',
                        margin: '0 auto 2rem auto',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.5rem'
                    }}>
                        🔐
                    </div>

                    <h1 style={{ fontSize: '1.5rem', marginBottom: '0.5rem', color: 'var(--gold)' }}>Admin Gateway</h1>

                    <p style={{ color: 'rgba(255,255,255,0.6)', marginBottom: '2.5rem', fontSize: '0.85rem' }}>
                        {isPasswordMode
                            ? "Authenticate via Admin Credentials"
                            : "Enter the verification code sent to your email."
                        }
                    </p>

                    {error && (
                        <div style={{
                            backgroundColor: 'rgba(255, 0, 0, 0.1)',
                            border: '1px solid rgba(255, 0, 0, 0.3)',
                            color: '#ff4444',
                            padding: '0.75rem',
                            borderRadius: '8px',
                            marginBottom: '1.5rem',
                            fontSize: '0.85rem'
                        }}>
                            <div>{error}</div>
                            {rawError && (
                                <details style={{ marginTop: '0.5rem', fontSize: '0.7rem', color: 'rgba(255,100,100,0.6)', cursor: 'pointer' }}>
                                    <summary>View Debug Info</summary>
                                    <pre style={{ textAlign: 'left', background: 'rgba(0,0,0,0.3)', padding: '0.5rem', marginTop: '0.3rem', overflow: 'auto', maxHeight: '100px' }}>
                                        {JSON.stringify(rawError, null, 2)}
                                    </pre>
                                </details>
                            )}
                        </div>
                    )}

                    <AnimatePresence mode="wait">
                        {isPasswordMode ? (
                            <motion.form
                                key="password-mode"
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 1.05 }}
                                onSubmit={handlePasswordLogin}
                                style={{ textAlign: 'left' }}
                            >
                                <div style={{ marginBottom: '1.5rem' }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.05rem', opacity: 0.7 }}>Admin Email</label>
                                    <input
                                        type="email"
                                        required
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        style={inputStyle}
                                        placeholder="admin@krishnachetana.in"
                                        disabled={isLoading}
                                    />
                                </div>
                                <div style={{ marginBottom: '2rem' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                                        <label style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.05rem', opacity: 0.7 }}>Password</label>
                                        <Link href="/forgot-password" style={{ fontSize: '0.8rem', color: 'var(--gold)', textDecoration: 'none', opacity: 0.8 }}>Forgot Password?</Link>
                                    </div>
                                    <input
                                        type="password"
                                        required
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        style={inputStyle}
                                        placeholder="••••••••"
                                        disabled={isLoading}
                                    />
                                </div>
                                <Button type="submit" variant="primary" style={{ width: '100%', backgroundColor: 'var(--gold)', color: '#120D0A' }} disabled={isLoading}>
                                    {isLoading ? "Signing in..." : "Sign In & Enter Dashboard"}
                                </Button>
                            </motion.form>
                        ) : step === 1 ? (
                            // Step 1 is handled by Password flow now, but keeping for legacy compatibility if needed
                            <motion.form
                                key="step1"
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 10 }}
                                onSubmit={handleSendOTP}
                                style={{ textAlign: 'left' }}
                            >
                                <div style={{ marginBottom: '2rem' }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.05rem', opacity: 0.7 }}>Admin Email</label>
                                    <input
                                        type="email"
                                        required
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        style={inputStyle}
                                        placeholder="admin@krishnachetana.in"
                                        disabled={isLoading}
                                    />
                                </div>
                                <Button type="submit" variant="primary" style={{ width: '100%', backgroundColor: 'var(--gold)', color: '#120D0A' }} disabled={isLoading}>
                                    {isLoading ? "Sending Code..." : "Send Access Code"}
                                </Button>

                                <div style={{ marginTop: '1.5rem', textAlign: 'center', borderTop: '1px solid rgba(212, 212, 212, 0.1)', paddingTop: '1.5rem' }}>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setIsPasswordMode(true);
                                            setError("");
                                        }}
                                        style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.5)', cursor: 'pointer', fontSize: '0.8rem' }}
                                    >
                                        Use Password login
                                    </button>
                                </div>
                            </motion.form>
                        ) : (
                            <motion.form
                                key="step2"
                                initial={{ opacity: 0, x: 10 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -10 }}
                                onSubmit={handleVerifyOTP}
                                style={{ textAlign: 'left' }}
                            >
                                <div style={{ marginBottom: '2rem' }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.05rem', opacity: 0.7 }}>Verification Code (OTP)</label>
                                    <input
                                        type="text"
                                        required
                                        maxLength={8}
                                        value={otp}
                                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                                        style={{ ...inputStyle, textAlign: 'center', fontSize: '1.5rem', letterSpacing: '0.2rem' }}
                                        placeholder="········"
                                        disabled={isLoading}
                                    />
                                    <p style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.4)', marginTop: '0.5rem' }}>
                                        Check your email for a 6 or 8 digit code.
                                    </p>
                                </div>
                                <Button type="submit" variant="primary" style={{ width: '100%', backgroundColor: 'var(--gold)', color: '#120D0A' }} disabled={isLoading}>
                                    {isLoading ? "Verifying..." : "Authorize & Enter"}
                                </Button>

                                <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
                                    <button
                                        type="button"
                                        onClick={async () => {
                                            setError("");
                                            setIsLoading(true);
                                            const res = await sendAdminOtp(email);
                                            if (res.success) {
                                                alert("New code sent!");
                                            } else {
                                                setError(res.error || "Failed to resend code.");
                                            }
                                            setIsLoading(false);
                                        }}
                                        style={{ background: 'none', border: 'none', color: 'var(--gold)', cursor: 'pointer', fontSize: '0.8rem', opacity: 0.6 }}
                                        disabled={isLoading}
                                    >
                                        Didn&apos;t get a code? Resend
                                    </button>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsPasswordMode(true);
                                        setStep(1);
                                    }}
                                    style={{ background: 'none', border: 'none', color: 'var(--gold)', marginTop: '1.5rem', width: '100%', cursor: 'pointer', fontSize: '0.85rem', opacity: 0.7 }}
                                >
                                    ← Back to Password
                                </button>
                            </motion.form>
                        )}
                    </AnimatePresence>
                </motion.div>

                <p style={{ textAlign: 'center', marginTop: '2rem', fontSize: '0.75rem', color: 'rgba(255,255,255,0.3)', fontStyle: 'italic' }}>
                    Access restricted to authorized Admin accounts.
                </p>
            </div>
        </main>
    );
}

const inputStyle = {
    width: '100%',
    padding: '0.8rem 1rem',
    borderRadius: '8px',
    border: '1px solid rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(0,0,0,0.2)',
    color: 'white',
    outline: 'none'
};
