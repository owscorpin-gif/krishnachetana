"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/components/AuthContext";
import { Button } from "@/components/Button";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
    const [email, setEmail] = useState("");
    const [otp, setOtp] = useState("");
    const [step, setStep] = useState(1); // 1: Email, 2: OTP
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const { sendAdminOtp, verifyAdminOtp, user, isAdmin } = useAuth();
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

        try {
            await sendAdminOtp(email);
            setStep(2);
        } catch (err) {
            setError(err.message || "Failed to send OTP. Ensure you are an authorized Admin.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleVerifyOTP = async (e) => {
        e.preventDefault();
        setError("");
        setIsLoading(true);

        try {
            await verifyAdminOtp(email, otp);
            // Redirection is handled in verifyAdminOtp or useEffect
        } catch (err) {
            setError(err.message || "Invalid OTP code. Please try again.");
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
                        {step === 1 ? "Enter your Admin email to receive an access code." : "Enter the 6-digit code sent to your email."}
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
                        {step === 1 ? (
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
