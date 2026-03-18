"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/components/AuthContext";
import { Button } from "@/components/Button";
import { Turnstile } from "@marsidev/react-turnstile";
import { useRef } from "react";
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
    const [is2FAInProgress, setIs2FAInProgress] = useState(false);
    const [rawError, setRawError] = useState(null);
    const [captchaToken, setCaptchaToken] = useState("");
    const captchaRef = useRef(null);
    const { login, sendAdminOtp, verifyAdminOtp, user, isAdmin } = useAuth();
    const router = useRouter();

    // If already an admin, go to dashboard
    useEffect(() => {
        // ONLY redirect if they are fully logged in AND we are not in the middle of a 2FA flow
        if (user && isAdmin && !is2FAInProgress && step !== 2) {
            if (window.location.pathname !== '/admin/dashboard') {
                router.push("/admin/dashboard");
            }
        }
    }, [user, isAdmin, router, step, is2FAInProgress]);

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
        }
        // Success redirection happens in verifyAdminOtp or useEffect
        setIsLoading(false);
    };

    const handlePasswordLogin = async (e) => {
        e.preventDefault();
        setError("");
        setIsLoading(true);
        setIs2FAInProgress(true); // GESTURE START: Lock the redirect immediately

        try {
            console.log("Starting Admin Password Verification for:", email);
            // Step 1: Verify Password (pass captchaToken)
            const { data, error: loginError } = await login(email, password, captchaToken);

            if (loginError) {
                setError(loginError.message || "Invalid email or password.");
                setIsLoading(false);
                // Reset captcha on failure
                captchaRef.current?.reset();
                setCaptchaToken("");
                return;
            }

            // Step 2: Trigger OTP
            console.log("Password verified, triggering OTP...");
            const otpResult = await sendAdminOtp(email);
            if (otpResult.success) {
                setIsPasswordMode(false);
                setStep(2);
                alert("Credentials verified. An 8-digit code has been sent to your email.");
            } else {
                setIs2FAInProgress(false); // Unlock redirect so they can see error or retry
                setError(`Password OK, but OTP failed: ${otpResult.error || "Check your Supabase Auth limits."}`);
                setRawError(otpResult.rawError);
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
                                <div style={{ marginBottom: '2rem' }}>
                                    <Turnstile
                                        ref={captchaRef}
                                        siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITEKEY}
                                        onSuccess={(token) => setCaptchaToken(token)}
                                        onExpire={() => setCaptchaToken("")}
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
