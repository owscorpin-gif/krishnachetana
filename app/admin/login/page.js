"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/components/AuthContext";
import { Button } from "@/components/Button";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
    const [email, setEmail] = useState("");
    const [otp, setOtp] = useState("");
    const [password, setPassword] = useState("");
    const [step, setStep] = useState(1); // 1: Email, 2: OTP
    const [isPasswordMode, setIsPasswordMode] = useState(true); // Default to Password mode due to OTP service issues
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const { login, sendAdminOtp, verifyAdminOtp, user, isAdmin } = useAuth();
    const router = useRouter();

    // If already an admin, go to dashboard
    useEffect(() => {
        if (user && isAdmin) {
            // Only push if we're not actually switching routes yet
            // This adds a small guard against infinite redirect loops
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

        const result = await verifyAdminOtp(email, otp);
        if (!result.success) {
            setError(result.error || "Invalid OTP code. Please try again.");
        }
        // Success redirection happens in verifyAdminOtp or useEffect
        setIsLoading(false);
    };

    const handlePasswordLogin = async (e) => {
        e.preventDefault();
        setError("");
        setIsLoading(true);

        try {
            // Step 1: Verify Password
            const { data, error: loginError } = await login(email, password, null);

            if (loginError) {
                setError(loginError.message || "Invalid email or password.");
                setIsLoading(false);
                return;
            }

            // Step 2: Ensure user is admin
            if (data.user?.user_metadata?.is_admin !== true) {
                setError("Access Denied: You do not have Admin privileges.");
                await logout(); // Clear non-admin session
                setIsLoading(false);
                return;
            }

            // Step 3: Trigger OTP
            const otpResult = await sendAdminOtp(email);
            if (otpResult.success) {
                setIsPasswordMode(false);
                setStep(2);
            } else {
                setError(otpResult.error || "Failed to send 2FA code. Please try again.");
            }
        } catch (err) {
            console.error("handlePasswordLogin error:", err);
            setError("Authentication service unavailable. Please try again later.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <main className="section-padding" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', backgroundColor: '#120D0A' }}>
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
                            ? "Step 1: Enter Admin Credentials"
                            : (step === 2 ? "Step 2: Enter 8-digit Access Code" : "Enter your Admin email.")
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
                            {error}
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
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.05rem', opacity: 0.7 }}>Password</label>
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
                                    {isLoading ? "Authenticating..." : "Continue to Verification"}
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
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.05rem', opacity: 0.7 }}>8-Digit OTP Code</label>
                                    <input
                                        type="text"
                                        required
                                        maxLength={8}
                                        value={otp}
                                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                                        style={{ ...inputStyle, textAlign: 'center', fontSize: '1.5rem', letterSpacing: '0.2rem' }}
                                        placeholder="00000000"
                                        disabled={isLoading}
                                    />
                                </div>
                                <Button type="submit" variant="primary" style={{ width: '100%', backgroundColor: 'var(--gold)', color: '#120D0A' }} disabled={isLoading}>
                                    {isLoading ? "Verifying..." : "Authorize & Enter"}
                                </Button>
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
                    Access restricted to core members with "is_admin" metadata.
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
