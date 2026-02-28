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
            router.push("/admin/dashboard");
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
            const { data, error } = await login(email, password, null); // Don't redirect yet

            if (error) {
                setError(error.message || "Invalid email or password.");
            } else {
                // The useEffect will handle redirection if isAdmin is true
                // But we check here to give immediate feedback if they aren't an admin
                if (data.user?.user_metadata?.is_admin !== true) {
                    setError("Access Denied: You do not have Admin privileges.");
                } else {
                    router.push("/admin/dashboard");
                }
            }
        } catch (err) {
            console.error("handlePasswordLogin outer catch:", err);
            setError("Connectivity issue: The server is unreachable. Please try again later.");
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
                            ? "Authenticating via Admin Credentials"
                            : (step === 1 ? "Enter your Admin email to receive an access code." : "Enter the 6-digit code sent to your email.")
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
                            {(error === "Failed to fetch" || error.includes("timeout") || error.includes("504")) && (
                                <div style={{ fontSize: '0.75rem', marginTop: '0.5rem', opacity: 0.8 }}>
                                    <strong>Tip:</strong> The authentication server is timing out (504). This usually means the Supabase project is having network issues.
                                    <br /><br />
                                    <strong>Action:</strong> Please try the "**Login with Password**" link below to bypass the access code requirement.
                                </div>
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
                                    {isLoading ? "Authenticating..." : "Login with Password"}
                                </Button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsPasswordMode(false);
                                        setError("");
                                    }}
                                    style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', marginTop: '1.5rem', width: '100%', cursor: 'pointer', fontSize: '0.75rem' }}
                                >
                                    Try Access Code (OTP) instead
                                </button>
                            </motion.form>
                        ) : step === 1 ? (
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
                                        Forgot code? <span style={{ color: 'var(--gold)', opacity: 0.8 }}>Login with Password</span>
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
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.05rem', opacity: 0.7 }}>6-Digit OTP Code</label>
                                    <input
                                        type="text"
                                        required
                                        maxLength={8}
                                        value={otp}
                                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                                        style={{ ...inputStyle, textAlign: 'center', fontSize: '1.5rem', letterSpacing: '0.5rem' }}
                                        placeholder="00000000"
                                        disabled={isLoading}
                                    />
                                </div>
                                <Button type="submit" variant="primary" style={{ width: '100%', backgroundColor: 'var(--gold)', color: '#120D0A' }} disabled={isLoading}>
                                    {isLoading ? "Verifying..." : "Authorize & Enter"}
                                </Button>
                                <button
                                    type="button"
                                    onClick={() => setStep(1)}
                                    style={{ background: 'none', border: 'none', color: 'var(--gold)', marginTop: '1.5rem', width: '100%', cursor: 'pointer', fontSize: '0.85rem', opacity: 0.7 }}
                                >
                                    ← Use a different email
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
