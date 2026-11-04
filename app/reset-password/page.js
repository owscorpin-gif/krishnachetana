"use client";

import { useState } from "react";
import { useAuth } from "@/components/AuthContext";
import { Button } from "@/components/Button";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";

export default function ResetPasswordPage() {
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [message, setMessage] = useState(null);
    const [error, setError] = useState(null);
    const { changePassword, profile } = useAuth();
    const router = useRouter();

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        setIsLoading(true);
        setError(null);

        try {
            const result = await changePassword(password);
            if (result.success) {
                const isAdminUser = profile?.role === 'admin' || profile?.role === 'super_admin';
                setMessage("Wisdom updated! Your password has been successfully reset. Redirecting to Login...");
                setTimeout(() => router.push(isAdminUser ? "/admin/login" : "/login"), 3000);
            } else {
                setError(result.error?.message || "Failed to reset password. The link might have expired.");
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
                    <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🛡️</div>
                    <h1 style={{ marginBottom: '1rem', color: 'var(--maroon)' }}>New Path</h1>
                    <p style={{ color: 'var(--sandalwood)', marginBottom: '2.5rem', fontSize: '0.95rem' }}>
                        Establish a new secure password for your spiritual journey.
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
                            <div style={{ marginBottom: '1.5rem' }}>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', fontWeight: '600' }}>New Password</label>
                                <input
                                    type="password"
                                    required
                                    minLength={6}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    style={{
                                        width: '100%',
                                        padding: '0.8rem 1rem',
                                        borderRadius: '12px',
                                        border: '1px solid var(--border)',
                                        backgroundColor: 'var(--background)',
                                        color: 'var(--foreground)'
                                    }}
                                    placeholder="••••••••"
                                    disabled={isLoading}
                                />
                            </div>

                            <div style={{ marginBottom: '2rem' }}>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', fontWeight: '600' }}>Confirm Password</label>
                                <input
                                    type="password"
                                    required
                                    minLength={6}
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    style={{
                                        width: '100%',
                                        padding: '0.8rem 1rem',
                                        borderRadius: '12px',
                                        border: '1px solid var(--border)',
                                        backgroundColor: 'var(--background)',
                                        color: 'var(--foreground)'
                                    }}
                                    placeholder="••••••••"
                                    disabled={isLoading}
                                />
                            </div>

                            <Button type="submit" variant="primary" style={{ width: '100%', marginBottom: '1.5rem' }} disabled={isLoading}>
                                {isLoading ? "Resetting..." : "Update Password"}
                            </Button>
                        </form>
                    )}
                </motion.div>
            </div>
        </main>
    );
}
