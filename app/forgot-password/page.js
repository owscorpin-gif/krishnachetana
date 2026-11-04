"use client";

import { useState } from "react";
import { useAuth } from "@/components/AuthContext";
import { Button } from "@/components/Button";
import Link from "next/link";
import { motion } from "framer-motion";

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [message, setMessage] = useState(null);
    const [error, setError] = useState(null);
    const { resetPassword } = useAuth();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);
        setMessage(null);

        try {
            const result = await resetPassword(email);
            if (result.success) {
                setMessage("Wisdom sent! Please check your inbox for the reset link.");
            } else {
                setError(result.error?.message || "We couldn't process this request. Please check your email and try again.");
            }
        } catch (err) {
            setError("Authentication service unavailable. Please try again later.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <main className="section-padding spiritual-gradient" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', paddingTop: 'calc(var(--nav-height) + 2rem)' }}>
            <div className="container" style={{ maxWidth: '450px' }}>
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    style={{
                        backgroundColor: 'var(--card-bg)',
                        padding: '3rem 2.5rem',
                        borderRadius: '30px',
                        boxShadow: '0 20px 50px rgba(0,0,0,0.05)',
                        border: '1px solid var(--border)',
                        textAlign: 'center'
                    }}
                >
                    <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🕯️</div>
                    <h1 style={{ marginBottom: '1rem', color: 'var(--maroon)' }}>Recover Access</h1>
                    <p style={{ color: 'var(--sandalwood)', marginBottom: '2.5rem', fontSize: '0.95rem' }}>
                        Enter your email to receive a sacred link to reset your password.
                    </p>

                    {message && (
                        <div style={{
                            backgroundColor: '#E6F4EA',
                            color: '#137333',
                            padding: '1rem',
                            borderRadius: '12px',
                            marginBottom: '1.5rem',
                            fontSize: '0.85rem',
                            border: '1px solid #CEEAD6'
                        }}>
                            {message}
                        </div>
                    )}

                    {error && (
                        <div style={{
                            backgroundColor: '#FCE8E6',
                            color: '#D93025',
                            padding: '1rem',
                            borderRadius: '12px',
                            marginBottom: '1.5rem',
                            fontSize: '0.85rem',
                            border: '1px solid #FAD2CF'
                        }}>
                            {error}
                        </div>
                    )}

                    {!message && (
                        <form onSubmit={handleSubmit} style={{ textAlign: 'left' }}>
                            <div style={{ marginBottom: '2rem' }}>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', fontWeight: '600' }}>Email Address</label>
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    style={{
                                        width: '100%',
                                        padding: '0.8rem 1rem',
                                        borderRadius: '12px',
                                        border: '1px solid var(--border)',
                                        backgroundColor: 'var(--background)',
                                        color: 'var(--foreground)'
                                    }}
                                    placeholder="name@example.com"
                                    disabled={isLoading}
                                />
                            </div>

                            <Button type="submit" variant="primary" style={{ width: '100%', marginBottom: '1.5rem' }} disabled={isLoading}>
                                {isLoading ? "Sending Link..." : "Send Reset Link"}
                            </Button>
                        </form>
                    )}

                    <p style={{ fontSize: '0.9rem', color: 'var(--foreground)', opacity: 0.7 }}>
                        Remembered your credentials? <Link href="/login" style={{ color: 'var(--saffron)', fontWeight: '600' }}>Sign In</Link>
                    </p>
                </motion.div>
            </div>
        </main>
    );
}
